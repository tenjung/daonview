"use client"

import { ColumnDef } from "@tanstack/react-table"
import { ArrowUpDown, Check, MessageCircle, Star, X } from "lucide-react"
import { Application } from "@/types/database"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider } from "@/components/ui/tooltip"
import {
    UserInfoCell,
    PhoneCell,
    SnsLinkCell,
    DateCell,
    StatusBadgeCell,
} from "@/components/data-table"
import ApplicationStatusBadge from "@/components/admin/ApplicationStatusBadge"
import AdminListActionMenu from "@/components/admin/AdminListActionMenu"
import { canSendSelectionKakao, getApplicationManagementStatus, isSelectedApplication, SELECTION_EMAIL_HOLD_REASONS, SELECTION_KAKAO_STATUS_LABELS, type SelectionEmailHold } from '@/lib/selectionEmailHold'

import { SatisfactionLevel } from "@/types/review"
import type { ManagedReview } from "@/types/reviewManagement"
import { StatusBadge } from "@/components/dashboard/StatusBadge"
import type { ApplicationKakaoDelivery } from '@/lib/selectionPreview'
import type { SelectionPreviewTab } from '@/components/dashboard/SelectionMessagePreviewModal'

// 표 안 시각(보류·카톡): 서버·브라우저가 같은 문자열을 만들도록 시간대·24시간제를 고정(하이드레이션 불일치 방지).
const TABLE_AT_FORMAT = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })

interface ColumnContext {
    emailHolds?: Map<number, SelectionEmailHold>
    onResolveEmailHold?: (hold: SelectionEmailHold) => void
    onSendSelectionKakao?: (hold: SelectionEmailHold) => void
    /** 신청별 최신 선정 안내 알림톡 상태 */
    kakaoDeliveries?: Map<number, ApplicationKakaoDelivery>
    /** 선정 안내 미리보기 모달(메일 재발송·카톡 발송 공용). canSendKakao는 관리자만 */
    onOpenSelectionPreview?: (app: Application, tab: SelectionPreviewTab) => void
    canSendKakao?: boolean
    onApprove: (app: Application) => void
    onReject: (id: number, name: string) => void
    onCancel: (id: number, name: string) => void
    onOpenReview: (userId: string, name: string) => void
    onOpenReputation: (userId: string, name: string) => void
    onResendNotification?: (app: Application) => void
    onReassignLink?: (app: Application) => void
    onUpdateTracking?: (id: number, company: string, number: string) => void
    onHandleExtension?: (id: number, action: 'APPROVED' | 'REJECTED') => void
    influencerStats?: Map<string, {
        tags: string[];
        cancellations: number;
        satisfaction: SatisfactionLevel[];
        daonIndex?: number;
    }>;
    reviewedInfluencerIds?: Set<string>;
    campaignType?: string;
    productUrlIndividual?: boolean;
    /** 신청자(user_id)별 제출 리뷰 */
    reviewsByUser?: Map<string, ManagedReview>;
    onOpenReviewDetail?: (review: ManagedReview, app: Application) => void;
}

function getDaysLeft(date: string) {
    const target = new Date(date);
    if (Number.isNaN(target.getTime())) return null;
    return Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

export function createApplicationColumns(context: ColumnContext): ColumnDef<Application>[] {
    const columns: ColumnDef<Application>[] = [
        // 체크박스
        {
            id: "select",
            header: ({ table }) => (
                <Checkbox
                    checked={table.getIsAllPageRowsSelected()}
                    onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
                    aria-label="모두 선택"
                />
            ),
            cell: ({ row }) => (
                <Checkbox
                    checked={row.getIsSelected()}
                    onCheckedChange={(value) => row.toggleSelected(!!value)}
                    aria-label="행 선택"
                />
            ),
            enableSorting: false,
            enableHiding: false,
            size: 50,
        },
        // 신청일시
        {
            accessorKey: "created_at",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                        className="whitespace-nowrap"
                    >
                        신청일시
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            meta: { columnLabel: "신청일시" },
            cell: ({ row }) => <DateCell date={row.getValue("created_at")} showTime={true} />,
            size: 160,
        },
        // 인플루언서 정보
        {
            accessorKey: "user",
            header: "인플루언서 정보",
            meta: { columnLabel: "인플루언서 정보" },
            cell: ({ row }) => {
                const userId = row.original.user_id;
                const stats = context.influencerStats?.get(userId);
                const daonIndex = stats?.daonIndex;
                
                return (
                    <div className="flex flex-col gap-1.5 py-1">
                        <UserInfoCell user={row.original.user} showAvatar={false} />
                        {daonIndex !== undefined ? (
                            <div className="pl-0">
                                {(() => {
                                    // 이전 거대 점수(수만 단위)와의 하위 호환성 대응
                                    let stars = daonIndex;
                                    if (daonIndex > 5) {
                                        if (daonIndex <= 1000) stars = 1;
                                        else if (daonIndex <= 5000) stars = 2;
                                        else if (daonIndex <= 20000) stars = 3;
                                        else if (daonIndex <= 50000) stars = 4;
                                        else stars = 5;
                                    }
                                
                                    return (
                                        <span className="inline-flex items-center gap-1.5 bg-gradient-to-r from-slate-50 to-gray-50 text-slate-600 px-2 py-0.5 rounded text-2xs font-bold border border-slate-200 shadow-sm" title={`블로그 영향력 지수 (최저 1 ~ 최고 5)`}>
                                            지수: <span className="tracking-widest text-[#FFB800] text-2xs drop-shadow-sm">
                                                {"★".repeat(stars || 1)}
                                            </span>
                                        </span>
                                    );
                                })()}
                            </div>
                        ) : null}
                    </div>
                );
            },
            enableSorting: false,
            size: 250,
        },
        {
            accessorKey: "user.phone_number",
            header: "연락처",
            meta: { columnLabel: "연락처" },
            cell: ({ row }) => {
                const phone = row.original.user?.phone_number;
                if (!phone || phone.trim().length < 10) {
                    return <span className="text-red-500 font-bold animate-pulse">미등록</span>;
                }
                return <PhoneCell phone={phone} />;
            },
            enableSorting: false,
            size: 130,
        },
        // SNS
        {
            accessorKey: "user.sns_url",
            header: "SNS",
            meta: { columnLabel: "SNS" },
            cell: ({ row }) => (
                <SnsLinkCell 
                    url={row.original.user?.sns_url} 
                    platform={row.original.user?.sns_url?.includes('instagram') ? 'instagram' : 'blog'}
                />
            ),
            enableSorting: false,
            size: 110,
        },
        // 신청 옵션
        {
            accessorKey: "selected_option",
            header: "신청 옵션",
            meta: { columnLabel: "신청 옵션" },
            cell: ({ row }) => {
                const option = row.getValue("selected_option") as string;
                if (!option) return '-';

                const options = option.split('|').map(s => s.trim());
                
                return (
                    <TooltipProvider>
                        <Tooltip delayDuration={0}>
                            <TooltipTrigger asChild>
                                <div className="max-w-[220px] flex items-center gap-1.5 text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded border border-blue-100 cursor-help">
                                    <span className="flex-1 truncate">{options[0]}</span>
                                    {options.length > 1 && (
                                        <span className="shrink-0 text-2xs bg-blue-200 text-blue-700 px-1.5 py-0.5 rounded-full font-bold leading-none">
                                            +{options.length - 1}
                                        </span>
                                    )}
                                </div>
                            </TooltipTrigger>
                            <TooltipContent className="p-0 overflow-hidden border-2 border-blue-100 shadow-2xl rounded-2xl w-[320px]">
                                <div className="bg-blue-600 px-3 py-2">
                                    <span className="text-2xs font-bold text-white uppercase tracking-widest flex items-center gap-1.5">
                                        <div className="w-1 h-1 rounded-full bg-white animate-pulse" />
                                        Selected Options
                                    </span>
                                </div>
                                <div className="p-4 space-y-3 bg-white">
                                    {options.map((opt, i) => (
                                        <div key={i} className="flex gap-3 items-start group">
                                            <div className="shrink-0 w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center text-2xs font-bold border border-blue-100 border-dashed group-hover:bg-blue-600 group-hover:text-white group-hover:border-transparent transition-all">
                                                {i + 1}
                                            </div>
                                            <div className="flex-1">
                                                <div className="text-2xs font-bold text-blue-400 mb-0.5">
                                                    {i + 1}순위 희망
                                                </div>
                                                <div className="text-xs font-semibold text-slate-700 leading-snug">
                                                    {opt.replace(/^[1-9]지망:\s*/, '')}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                );
            },
            enableSorting: false,
            size: 250,
        },
        // 신청 메시지
        {
            accessorKey: "application_message",
            header: "신청 메시지",
            meta: { columnLabel: "신청 메시지" },
            cell: ({ row }) => {
                const message = row.getValue("application_message") as string;
                if (!message) return <div className="text-sm text-gray-400">-</div>;

                return (
                    <TooltipProvider>
                        <Tooltip delayDuration={300}>
                            <TooltipTrigger asChild>
                                <div className="max-w-[250px] truncate text-sm text-gray-700 cursor-help hover:text-gray-900">
                                    {message}
                                </div>
                            </TooltipTrigger>
                            <TooltipContent 
                                side="bottom" 
                                align="start"
                                className="max-w-[400px] z-50 p-4 border border-gray-100 shadow-xl rounded-xl"
                            >
                                <p className="text-sm leading-relaxed whitespace-pre-wrap word-break break-all">
                                    {message}
                                </p>
                            </TooltipContent>
                        </Tooltip>
                    </TooltipProvider>
                );
            },
            enableSorting: false,
            size: 300,
        },
        // 송장 정보 (배송체험일 경우에만 표시)
        ...(context.campaignType === 'DELIVERY' ? [{
            id: "tracking",
            header: "송장 정보",
            meta: { columnLabel: "송장 정보" },
            cell: ({ row }: { row: any }) => {
                const app = row.original;
                const isSelected = (app.status?.toUpperCase() === 'APPROVED' || app.status?.toUpperCase() === 'SELECTED');
                
                return (
                    <div className="flex flex-col gap-1 min-w-[100px]">
                        {app.tracking_company && app.tracking_number ? (
                            <div className="text-sm">
                                <div className="font-medium text-blue-600">{app.tracking_company}</div>
                                <div className="text-gray-500 font-mono text-2xs">{app.tracking_number}</div>
                            </div>
                        ) : (
                            <span className="text-xs text-gray-400 italic">미등록</span>
                        )}
                        {isSelected && (
                            <button 
                                onClick={() => context.onUpdateTracking?.(app.id, app.tracking_company || '', app.tracking_number || '')}
                                className="text-2xs text-primary hover:underline w-fit"
                            >
                                {app.tracking_number ? '수정' : '입력'}
                            </button>
                        )}
                    </div>
                );
            },
            enableSorting: false,
            size: 150,
        }] : []),
        // 리뷰 마감/연장
        {
            id: "deadline",
            header: "리뷰 마감",
            meta: { columnLabel: "리뷰 마감" },
            cell: ({ row }) => {
                const app = row.original;
                if (!app.review_deadline) return <span className="text-gray-400">-</span>;
                
                return (
                    <div className="flex flex-col gap-1">
                        <DateCell date={app.review_deadline} />
                        {app.extension_status === 'PENDING' && (
                            <div className="bg-orange-50 p-1.5 rounded border border-orange-100 mt-1">
                                <div className="text-2xs text-orange-600 font-bold mb-1">연장 요청됨</div>
                                <div className="text-2xs text-gray-500 line-clamp-2 italic">"{app.extension_reason}"</div>
                                <div className="flex gap-1 mt-1">
                                    <button 
                                        onClick={() => context.onHandleExtension?.(app.id, 'APPROVED')}
                                        className="text-2xs bg-orange-500 text-white px-1.5 py-0.5 rounded font-bold"
                                    >
                                        승인
                                    </button>
                                    <button 
                                        onClick={() => context.onHandleExtension?.(app.id, 'REJECTED')}
                                        className="text-2xs bg-gray-400 text-white px-1.5 py-0.5 rounded font-bold"
                                    >
                                        거절
                                    </button>
                                </div>
                            </div>
                        )}
                        {app.extension_status === 'APPROVED' && <span className="text-2xs text-green-600 font-bold">연장됨 (+7일)</span>}
                    </div>
                );
            },
            enableSorting: false,
            size: 150,
        },
        // 평판 정보
        {
            id: "influencer_rep",
            header: ({ column }) => (
                <div className="whitespace-nowrap text-center font-bold px-2">
                    평판
                </div>
            ),
            meta: { columnLabel: "평판" },
            cell: ({ row }) => {
                const userId = row.original.user_id;
                const stats = context.influencerStats?.get(userId);
                
                const satisfaction = stats?.satisfaction || [];
                const satisfiedCount = satisfaction.filter(s => s.toUpperCase() === 'SATISFIED').length;
                const normalCount = satisfaction.filter(s => s.toUpperCase() === 'NORMAL').length;
                const dissatisfiedCount = satisfaction.filter(s => s.toUpperCase() === 'DISSATISFIED').length;

                const hasIssue = (stats?.cancellations || 0) > 0 || stats?.tags.some(t => t.toUpperCase().includes('느려요') || t.toUpperCase().includes('지연'));

                return (
                    <div className="flex justify-center min-w-[80px]">
                        <button 
                            onClick={() => context.onOpenReputation(userId, row.original.user?.nickname || '인플루언서')}
                            className="flex items-center gap-1 hover:bg-gray-100 px-2 py-1 rounded-full transition-all border border-transparent hover:border-gray-200 group"
                        >
                            <div className="flex items-center -space-x-1">
                                {satisfiedCount > 0 && <span className="text-sm">😊</span>}
                                {normalCount > 0 && <span className="text-sm">😐</span>}
                                {dissatisfiedCount > 0 && <span className="text-sm">😡</span>}
                                {satisfaction.length === 0 && <span className="text-2xs font-bold text-gray-300">없음</span>}
                            </div>
                            
                            {hasIssue && (
                                <div className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse shrink-0" title="특이사항(취소/지연) 있음" />
                            )}

                            <span className="text-2xs font-bold text-gray-400 group-hover:text-primary transition-colors hidden group-hover:inline ml-1 whitespace-nowrap">
                                상세
                            </span>
                        </button>
                    </div>
                );
            },
            enableSorting: false,
            size: 100,
        },
        // 상태
        {
            accessorKey: "status",
            header: ({ column }) => {
                return (
                    <Button
                        variant="ghost"
                        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
                        className="whitespace-nowrap"
                    >
                        상태
                        <ArrowUpDown className="ml-2 h-4 w-4" />
                    </Button>
                )
            },
            meta: { columnLabel: "상태" },
            cell: ({ row }) => {
                const hold = context.emailHolds?.get(row.original.id);
                if (getApplicationManagementStatus(row.original.status, hold) !== 'HELD' || !hold) {
                    const kakao = context.kakaoDeliveries?.get(row.original.id);
                    if (!kakao) return <ApplicationStatusBadge status={row.getValue("status")} />;
                    return <div className="flex flex-col items-start gap-1 text-xs">
                        <ApplicationStatusBadge status={row.getValue("status")} />
                        <button type="button" disabled={!context.onOpenSelectionPreview} onClick={() => context.onOpenSelectionPreview?.(row.original, 'KAKAO')}
                            className={`text-left ${kakao.status === 'SENT' ? 'text-green-700' : kakao.status === 'FAILED' ? 'text-red-600' : 'text-amber-700'} ${context.onOpenSelectionPreview ? 'hover:underline' : ''}`}>
                            {SELECTION_KAKAO_STATUS_LABELS[kakao.status]} · <time dateTime={kakao.at}>{TABLE_AT_FORMAT.format(new Date(kakao.at))}</time>
                        </button>
                    </div>;
                }
                return <div className="flex min-w-[170px] max-w-[240px] flex-col gap-1 text-xs">
                    <span className="w-fit rounded bg-amber-100 px-2 py-1 font-semibold text-amber-900">보류됨 · 메일 반송</span>
                    <span>{SELECTION_EMAIL_HOLD_REASONS[hold.reason]}</span>
                    <span className="break-all text-gray-600">{hold.recipient}</span>
                    <time dateTime={hold.occurredAt} className="text-gray-500">{TABLE_AT_FORMAT.format(new Date(hold.occurredAt))}</time>
                    {(context.onSendSelectionKakao || context.onResolveEmailHold) && <div className="mt-1 flex flex-wrap gap-1">
                        {context.onSendSelectionKakao && canSendSelectionKakao(hold) && <Button variant="outline" size="sm" className="h-7 w-fit text-xs" onClick={() => context.onSendSelectionKakao?.(hold)}>{hold.kakao ? '카톡 재발송' : '카톡 발송'}</Button>}
                        {context.onResolveEmailHold && <Button variant="outline" size="sm" className="h-7 w-fit text-xs" onClick={() => context.onResolveEmailHold?.(hold)}>보류 해제</Button>}
                    </div>}
                    {hold.kakao && <span className={hold.kakao.status === 'SENT' ? 'text-green-700' : hold.kakao.status === 'FAILED' ? 'text-red-600' : 'text-amber-700'}>
                        {SELECTION_KAKAO_STATUS_LABELS[hold.kakao.status]} · <time dateTime={hold.kakao.at}>{TABLE_AT_FORMAT.format(new Date(hold.kakao.at))}</time>
                    </span>}
                </div>;
            },
            size: 120,
        },
        // 리뷰 (제출 내역 + 상세 모달)
        {
            id: "review",
            header: "리뷰",
            meta: { columnLabel: "리뷰" },
            cell: ({ row }) => {
                const app = row.original;
                const review = context.reviewsByUser?.get(app.user_id);
                if (review) {
                    return (
                        <div className="flex min-w-[130px] flex-col items-start gap-1">
                            <StatusBadge domain="REVIEW" status={review.status} />
                            <span className="text-xs text-gray-500">{new Date(review.created_at).toLocaleDateString('ko-KR')} 제출</span>
                            {context.onOpenReviewDetail && (
                                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => context.onOpenReviewDetail?.(review, app)}>
                                    상세 보기
                                </Button>
                            )}
                        </div>
                    );
                }
                if (isSelectedApplication(app.status)) {
                    const daysLeft = app.review_deadline ? getDaysLeft(app.review_deadline) : null;
                    return (
                        <span className="text-xs font-medium text-gray-500">
                            미제출{daysLeft !== null ? ` · ${daysLeft < 0 ? '마감 지남' : daysLeft === 0 ? 'D-Day' : `D-${daysLeft}`}` : ''}
                        </span>
                    );
                }
                return <span className="text-gray-400">-</span>;
            },
            enableSorting: false,
            size: 140,
        },
        // 관리
        {
            id: "actions",
            header: () => <div className="text-center w-full">관리</div>,
            meta: { columnLabel: "관리" },
            cell: ({ row }) => {
                const app = row.original;
                const user = app.user;
                const hasPhoneNumber = user?.phone_number && user.phone_number.trim().length >= 10;
                const isPending = app.status?.toUpperCase() === 'PENDING';
                const isSelected = app.status?.toUpperCase() === 'APPROVED' || app.status?.toUpperCase() === 'SELECTED';
                const isReviewed = context.reviewedInfluencerIds?.has(app.user_id);

                return (
                    <div className="flex justify-center items-center gap-1 flex-nowrap w-full">
                        {isPending ? (
                            <AdminListActionMenu
                                label="신청 관리"
                                widthClass="w-36"
                                items={[
                                    {
                                        key: "approve",
                                        label: "승인",
                                        icon: <Check size={14} />,
                                        onSelect: () => context.onApprove(app),
                                        variant: "success",
                                        disabled: !hasPhoneNumber,
                                    },
                                    {
                                        key: "reject",
                                        label: "거절",
                                        icon: <X size={14} />,
                                        onSelect: () => context.onReject(app.id, user?.nickname || '사용자'),
                                    },
                                ]}
                            />
                        ) : isSelected ? (
                            <div className="flex gap-1 items-center justify-center">
                                {isReviewed ? (
                                    <div className="bg-gray-100 text-gray-500 text-2xs font-bold px-2 py-1 rounded-md border border-gray-200 flex items-center gap-1 whitespace-nowrap">
                                        <div className="w-1 h-1 rounded-full bg-gray-400" />
                                        평가완료
                                    </div>
                                ) : (
                                    <Button
                                        size="sm"
                                        onClick={() => context.onOpenReview(app.user_id, user?.nickname || '인플루언서')}
                                        className="bg-yellow-500 hover:bg-yellow-600 whitespace-nowrap h-7 px-2 shadow-sm text-2xs"
                                    >
                                        <Star size={12} className="mr-1 fill-white" /> 평가
                                    </Button>
                                )}
                                <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => context.onOpenSelectionPreview ? context.onOpenSelectionPreview(app, 'EMAIL') : context.onResendNotification?.(app)}
                                    className="border-blue-500 text-blue-600 hover:bg-blue-50 whitespace-nowrap h-7 px-2 text-2xs"
                                >
                                    재발송
                                </Button>
                                {context.productUrlIndividual && (
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        onClick={() => context.onReassignLink?.(app)}
                                        className="border-indigo-500 text-indigo-600 hover:bg-indigo-50 whitespace-nowrap h-7 px-2 text-2xs"
                                    >
                                        링크
                                    </Button>
                                )}
                                {/* 선정 취소는 잘못 누르지 않도록 표 버튼이 아니라 [⋯] 메뉴 맨 아래 위험 항목으로 둔다(관리자·광고주 공통). */}
                                <AdminListActionMenu
                                    label="기타 동작"
                                    buttonText="⋯"
                                    widthClass="w-44"
                                    items={[
                                        ...(context.canSendKakao && context.onOpenSelectionPreview ? [{
                                            key: "selection-kakao",
                                            label: "카톡 선정 안내",
                                            icon: <MessageCircle size={14} />,
                                            onSelect: () => context.onOpenSelectionPreview?.(app, 'KAKAO'),
                                        }] : []),
                                        {
                                            key: "cancel-selection",
                                            label: "선정 취소",
                                            icon: <X size={14} />,
                                            variant: "destructive" as const,
                                            separatorBefore: Boolean(context.canSendKakao && context.onOpenSelectionPreview),
                                            onSelect: () => context.onCancel(app.id, user?.nickname || '인플루언서'),
                                        },
                                    ]}
                                />

                            </div>
                        ) : (
                            isReviewed ? (
                                <div className="bg-gray-100 text-gray-500 text-2xs font-bold px-2 py-1 rounded-md border border-gray-200 flex items-center gap-1 whitespace-nowrap">
                                    <div className="w-1 h-1 rounded-full bg-gray-400" />
                                    평가완료
                                </div>
                            ) : (
                                <Button
                                    size="sm"
                                    onClick={() => context.onOpenReview(app.user_id, user?.nickname || '인플루언서')}
                                    className="bg-yellow-500 hover:bg-yellow-600 whitespace-nowrap h-8 px-2.5 shadow-sm"
                                >
                                    <Star size={14} className="mr-1 fill-white" /> 평가
                                </Button>
                            )
                        )}
                    </div>
                );
            },
            enableSorting: false,
            enableHiding: false,
            size: 130,
        },
    ];
    // Keep the management classification beside the applicant, before operational fields.
    const statusIndex = columns.findIndex(column => 'accessorKey' in column && column.accessorKey === 'status');
    const [statusColumn] = columns.splice(statusIndex, 1);
    columns.splice(3, 0, statusColumn);
    return columns;
}
