'use client';

import { useState, useRef, useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { BankSelect } from '@/components/payout/BankSelect';
import { isValidBankName } from '@/constants/banks';
import { X, Upload, Loader2, Camera, Link as LinkIcon } from 'lucide-react';
import { isNaverBlogPostUrl, type CampaignReviewMode } from '@/lib/campaignPurchase';
import { REVIEW_PROOF_BUCKET, getReviewProofPathPrefix } from '@/lib/reviews/proofStorage';

interface ReviewSubmitModalProps {
    isOpen: boolean;
    onClose: () => void;
    applicationId: number;
    campaignId: number;
    campaignTitle: string;
    reviewMode: CampaignReviewMode;
    onSuccess: () => void;
}

export default function ReviewSubmitModal({
    isOpen,
    onClose,
    applicationId,
    campaignId,
    campaignTitle,
    reviewMode,
    onSuccess
}: ReviewSubmitModalProps) {
    const router = useRouter();
    const isPurchaseExperience = reviewMode === 'PURCHASE';
    const isNaverBlogReview = reviewMode === 'NAVER_BLOG';
    const [reviewUrl, setReviewUrl] = useState('');
    const [reviewContent, setReviewContent] = useState('');
    const [mediaUrls, setMediaUrls] = useState<string[]>([]);
    const [purchaseAmountProofUrl, setPurchaseAmountProofUrl] = useState('');
    const [purchaseReviewProofUrl, setPurchaseReviewProofUrl] = useState('');
    // 증빙은 private 버킷 경로로 저장하므로, 미리보기는 업로드한 로컬 파일의 object URL로만 보여준다.
    const [previewUrls, setPreviewUrls] = useState<Record<string, string>>({});
    const [bankName, setBankName] = useState('');
    const [accountHolder, setAccountHolder] = useState('');
    const [accountNumber, setAccountNumber] = useState('');
    const [isUploading, setIsUploading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [dialog, setDialog] = useState<HTMLDivElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const paymentProofInputRef = useRef<HTMLInputElement>(null);
    const reviewProofInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const viewport = window.visualViewport;
        if (!isOpen || !viewport || !dialog) return;

        const syncViewport = () => {
            // The on-screen keyboard can shrink the visual viewport without resizing 100vh.
            dialog.style.setProperty('--review-dialog-height', `${viewport.height}px`);
            dialog.style.setProperty('--review-dialog-center', `${viewport.offsetTop + viewport.height / 2}px`);
        };
        syncViewport();
        viewport.addEventListener('resize', syncViewport);
        viewport.addEventListener('scroll', syncViewport);
        return () => {
            viewport.removeEventListener('resize', syncViewport);
            viewport.removeEventListener('scroll', syncViewport);
        };
    }, [dialog, isOpen]);

    useEffect(() => {
        if (!isOpen) return;

        const loadProfilePayoutInfo = async () => {
            const response = await fetch('/api/reviews/submit', { cache: 'no-store' });
            if (!response.ok) return;
            const data = await response.json() as {
                payout?: { bankName?: string; accountHolder?: string; accountNumber?: string };
            };
            setBankName(data.payout?.bankName || '');
            setAccountHolder(data.payout?.accountHolder || '');
            setAccountNumber(data.payout?.accountNumber || '');
        };

        loadProfilePayoutInfo();
    }, [isOpen]);

    const handleMediaUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) return;

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            toast.error('로그인이 필요합니다.');
            return;
        }

        setIsUploading(true);
        const newUrls: string[] = [];

        try {
            for (let i = 0; i < files.length; i++) {
                const file = files[i];
                const fileExt = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
                const fileName = `${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
                const filePath = `${getReviewProofPathPrefix(campaignId, user.id)}${fileName}`;

                const { error: uploadError } = await supabase.storage
                    .from(REVIEW_PROOF_BUCKET)
                    .upload(filePath, file);

                if (uploadError) throw uploadError;

                const previewUrl = URL.createObjectURL(file);
                setPreviewUrls(prev => ({ ...prev, [filePath]: previewUrl }));
                newUrls.push(filePath);
            }

            setMediaUrls(prev => [...prev, ...newUrls]);
            toast.success(`${newUrls.length}개의 파일이 업로드되었습니다.`);
        } catch (error) {
            console.error('Upload error:', error);
            toast.error('파일 업로드 중 오류가 발생했습니다.');
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const removeMedia = (url: string) => {
        setMediaUrls(prev => prev.filter(u => u !== url));
    };

    const uploadSingleProof = async (
        e: React.ChangeEvent<HTMLInputElement>,
        slot: 'PAYMENT' | 'REVIEW'
    ) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
            toast.error('로그인이 필요합니다.');
            return;
        }

        setIsUploading(true);
        try {
            const fileExt = (file.name.split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '') || 'jpg';
            const fileName = `${Date.now()}_${slot.toLowerCase()}_${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
            const filePath = `${getReviewProofPathPrefix(campaignId, user.id)}${fileName}`;

            const { error: uploadError } = await supabase.storage
                .from(REVIEW_PROOF_BUCKET)
                .upload(filePath, file);
            if (uploadError) throw uploadError;

            const previewUrl = URL.createObjectURL(file);
            setPreviewUrls(prev => ({ ...prev, [filePath]: previewUrl }));
            if (slot === 'PAYMENT') setPurchaseAmountProofUrl(filePath);
            else setPurchaseReviewProofUrl(filePath);
            toast.success('증빙 이미지가 업로드되었습니다.');
        } catch (error) {
            console.error('Single proof upload error:', error);
            toast.error('증빙 업로드 중 오류가 발생했습니다.');
        } finally {
            setIsUploading(false);
            e.target.value = '';
        }
    };

    const handleSubmit = async () => {
        if (isNaverBlogReview && !isNaverBlogPostUrl(reviewUrl)) {
            toast.error('네이버 블로그 게시글 링크를 입력해 주세요.');
            return;
        }
        if (!isPurchaseExperience && !reviewUrl.trim()) {
            toast.error('리뷰 주소(URL)를 입력해주세요.');
            return;
        }

        if (isPurchaseExperience) {
            if (!purchaseAmountProofUrl || !purchaseReviewProofUrl) {
                toast.error('구매금액 스샷과 구매평 스샷을 각각 업로드해주세요.');
                return;
            }
            if (!bankName.trim() || !accountHolder.trim() || !accountNumber.trim()) {
                toast.error('리워드 정산을 위해 계좌정보(은행/예금주/계좌번호)를 입력해주세요.');
                return;
            }
            if (!isValidBankName(bankName)) {
                toast.error('은행을 목록에서 선택해주세요.');
                return;
            }
        }

        setIsSubmitting(true);
        try {
            const response = await fetch('/api/reviews/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    applicationId,
                    campaignId,
                    reviewUrl,
                    reviewContent: isNaverBlogReview ? '' : reviewContent,
                    mediaUrls: isNaverBlogReview ? [] : mediaUrls,
                    purchaseAmountProofUrl,
                    purchaseReviewProofUrl,
                    bankName,
                    accountHolder,
                    accountNumber,
                }),
            });
            const result = await response.json() as { error?: string; cacheWarning?: string };
            if (!response.ok) {
                throw new Error(result.error || '리뷰 등록에 실패했습니다.');
            }

            toast.success(
                isPurchaseExperience
                    ? '리뷰와 증빙이 등록되었습니다. 확인 후 페이백이 진행됩니다.'
                    : '리뷰가 성공적으로 등록되었습니다!'
            );
            if (result.cacheWarning) toast.warning(result.cacheWarning);
            window.dispatchEvent(new Event('campaign-data-changed'));
            onSuccess();
            onClose();
            // Reset state
            setReviewUrl('');
            setReviewContent('');
            setMediaUrls([]);
            setPurchaseAmountProofUrl('');
            setPurchaseReviewProofUrl('');
            setBankName('');
            setAccountHolder('');
            setAccountNumber('');
        } catch (error) {
            console.error('Submission error:', error);
            toast.error(error instanceof Error ? error.message : '리뷰 등록 중 오류가 발생했습니다.');
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent
                ref={setDialog}
                className="top-[var(--review-dialog-center,50%)] max-h-[calc(var(--review-dialog-height,100vh)_-_1.5rem)] overflow-y-auto overscroll-y-contain transition-none sm:max-w-[500px] rounded-3xl p-0 border-none shadow-2xl"
            >
                <DialogHeader className="p-6 bg-slate-900 text-white">
                    <DialogTitle className="text-xl font-bold flex items-center gap-2">
                        <Camera className="text-rose-400" /> 리뷰 등록하기
                    </DialogTitle>
                    <p className="text-slate-400 text-sm font-medium mt-1">{campaignTitle}</p>
                </DialogHeader>

                <div className="p-6 space-y-6 bg-white">
                    <div className="space-y-2">
                        <Label htmlFor="reviewUrl" className="text-sm font-bold text-slate-700 flex items-center gap-1.5">
                            <LinkIcon size={14} className="text-rose-500" />
                            {isNaverBlogReview ? '네이버 블로그 게시글 링크' : '리뷰 주소 (URL)'}
                            {isPurchaseExperience ? ' (선택)' : ''}
                        </Label>
                        <Input
                            id="reviewUrl"
                            placeholder={isPurchaseExperience ? '구매평 체험은 생략 가능 (선택 입력)' : isNaverBlogReview ? 'https://blog.naver.com/...' : 'https://'}
                            value={reviewUrl}
                            onChange={(e) => setReviewUrl(e.target.value)}
                            className="h-12 rounded-xl bg-slate-50 border-slate-200 focus:ring-rose-500 focus:border-rose-500 font-medium"
                        />
                    </div>

                    {!isNaverBlogReview && (
                        <div className="space-y-2">
                            <Label htmlFor="reviewContent" className="text-sm font-bold text-slate-700">리뷰 한줄평 (선택)</Label>
                            <Textarea
                                id="reviewContent"
                                placeholder="제품에 대한 간단한 소감을 남겨주세요."
                                value={reviewContent}
                                onChange={(e) => setReviewContent(e.target.value)}
                                className="rounded-xl bg-slate-50 border-slate-200 focus:ring-rose-500 focus:border-rose-500 min-h-[100px]"
                            />
                        </div>
                    )}

                    {isPurchaseExperience ? (
                        <div className="space-y-3">
                            <Label className="text-sm font-bold text-slate-700">구매평 증빙 업로드 (필수)</Label>
                            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium leading-relaxed text-amber-800">
                                구매금액이나 주문자 이름이 잘 보이지 않으면 리워드 검수에서 반려될 수 있습니다.
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                                    <p className="text-xs font-bold text-slate-800">1) 구매금액 스샷</p>
                                    <p className="flex-1 text-2xs text-slate-500 leading-relaxed">
                                        실제 결제한 구매금액과 성함(주문자명)이 한 화면에서 명확하게 보이게 업로드해 주세요.
                                    </p>
                                    {purchaseAmountProofUrl ? (
                                        <div className="relative h-24 rounded-lg overflow-hidden border border-slate-200 group">
                                            <img src={previewUrls[purchaseAmountProofUrl]} alt="구매금액 증빙" className="w-full h-full object-contain" />
                                            <button
                                                type="button"
                                                onClick={() => setPurchaseAmountProofUrl('')}
                                                className="absolute top-1 right-1 p-0.5 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <X size={12} />
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => paymentProofInputRef.current?.click()}
                                            disabled={isUploading}
                                            className="w-full h-24 rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-500 hover:border-rose-400 hover:text-rose-500 transition-all bg-white"
                                        >
                                            {isUploading ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
                                            <span className="text-2xs font-bold mt-1">구매금액 스샷 업로드</span>
                                        </button>
                                    )}
                                </div>

                                <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                                    <p className="text-xs font-bold text-slate-800">2) 구매평 스샷</p>
                                    <p className="flex-1 text-2xs text-slate-500 leading-relaxed">
                                        쇼핑몰에 작성한 구매평 내용이 잘 보이도록 캡처해 주세요.
                                    </p>
                                    {purchaseReviewProofUrl ? (
                                        <div className="relative h-24 rounded-lg overflow-hidden border border-slate-200 group">
                                            <img src={previewUrls[purchaseReviewProofUrl]} alt="구매평 증빙" className="w-full h-full object-contain" />
                                            <button
                                                type="button"
                                                onClick={() => setPurchaseReviewProofUrl('')}
                                                className="absolute top-1 right-1 p-0.5 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <X size={12} />
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            type="button"
                                            onClick={() => reviewProofInputRef.current?.click()}
                                            disabled={isUploading}
                                            className="w-full h-24 rounded-lg border-2 border-dashed border-slate-300 flex flex-col items-center justify-center text-slate-500 hover:border-rose-400 hover:text-rose-500 transition-all bg-white"
                                        >
                                            {isUploading ? <Loader2 className="animate-spin" size={18} /> : <Upload size={18} />}
                                            <span className="text-2xs font-bold mt-1">구매평 스샷 업로드</span>
                                        </button>
                                    )}
                                </div>
                            </div>

                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                ref={paymentProofInputRef}
                                onChange={(e) => uploadSingleProof(e, 'PAYMENT')}
                            />
                            <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                ref={reviewProofInputRef}
                                onChange={(e) => uploadSingleProof(e, 'REVIEW')}
                            />
                        </div>
                    ) : !isNaverBlogReview && (
                        <div className="space-y-3">
                            <Label className="text-sm font-bold text-slate-700 flex items-center justify-between">
                                <span>리뷰 사진/영상 첨부 (최대 5개)</span>
                                <span className="text-2xs text-slate-400 font-bold uppercase tracking-wider">{mediaUrls.length} / 5</span>
                            </Label>

                            <div className="grid grid-cols-5 gap-2">
                                {mediaUrls.map((url, index) => (
                                    <div key={index} className="relative aspect-square rounded-lg overflow-hidden border border-slate-100 group">
                                        <img src={previewUrls[url]} alt={`media-${index}`} className="w-full h-full object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => removeMedia(url)}
                                            className="absolute top-1 right-1 p-0.5 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            <X size={12} />
                                        </button>
                                    </div>
                                ))}
                                {mediaUrls.length < 5 && (
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        disabled={isUploading}
                                        className="aspect-square rounded-lg border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 hover:border-rose-400 hover:text-rose-400 transition-all bg-slate-50/50"
                                    >
                                        {isUploading ? <Loader2 className="animate-spin" size={20} /> : <Upload size={20} />}
                                        <span className="text-2xs font-bold mt-1">추가</span>
                                    </button>
                                )}
                            </div>
                            <input
                                type="file"
                                multiple
                                accept="image/*,video/*"
                                className="hidden"
                                ref={fileInputRef}
                                onChange={handleMediaUpload}
                            />
                            <p className="text-2xs text-slate-400 font-medium leading-relaxed">
                                ※ 증빙용 사진 및 영상을 업로드해 주세요. (관리자 확인용)
                            </p>
                        </div>
                    )}

                    {isPurchaseExperience && (
                        <div className="space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                            <Label className="text-sm font-bold text-amber-900">리워드 정산 계좌 정보 (필수)</Label>
                            <p className="rounded-xl border border-amber-200 bg-white px-3 py-2.5 text-xs font-bold leading-relaxed text-amber-800">
                                구매금액과 구매평 증빙이 정상 확인되면 1~2영업일 내 아래 계좌로 페이백됩니다.
                            </p>
                            <BankSelect
                                value={bankName}
                                onChange={setBankName}
                                className="border-amber-200"
                            />
                            <Input
                                placeholder="예금주"
                                value={accountHolder}
                                onChange={(e) => setAccountHolder(e.target.value)}
                                className="h-11 rounded-xl bg-white border-amber-200"
                            />
                            <Input
                                placeholder="계좌번호 ('-' 없이 입력 권장)"
                                value={accountNumber}
                                onChange={(e) => setAccountNumber(e.target.value)}
                                className="h-11 rounded-xl bg-white border-amber-200"
                            />
                            <p className="text-2xs text-amber-800 font-medium">
                                입력한 계좌정보는 프로필 정산 정보로 저장됩니다.
                            </p>
                            <button
                                type="button"
                                onClick={() => router.push('/profile/edit?tab=payout')}
                                className="text-2xs font-bold text-amber-900 underline"
                            >
                                프로필에서 계좌정보 입력/수정하기
                            </button>
                        </div>
                    )}
                </div>

                <DialogFooter className="p-4 sm:p-6 bg-slate-50 flex flex-row items-center gap-2">
                    <Button
                        variant="ghost"
                        size="lg"
                        onClick={onClose}
                        className="flex-1 text-slate-500 hover:bg-slate-100"
                    >
                        취소
                    </Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={isSubmitting || (!isPurchaseExperience && !reviewUrl.trim())}
                        size="lg"
                        className="flex-[2]"
                    >
                        {isSubmitting ? <Loader2 className="animate-spin" /> : null}
                        리뷰 등록 완료
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
