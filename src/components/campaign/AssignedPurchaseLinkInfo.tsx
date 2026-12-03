'use client';

// 배정 구매링크 표시 (공통): 리뷰 상세 모달의 "구매 정보"와 관리자·광고주 구매링크 재할당 창의 "현재 배정 링크"가 함께 사용한다.
// 배정 옵션·링크 번호·URL 표시는 이 컴포넌트 한 곳에서만 관리한다.
import { toast } from 'sonner';
import { Copy, ExternalLink } from 'lucide-react';

import { cn } from '@/lib/utils';

export interface AssignedPurchaseLinkData {
  assigned_option_label?: string | null;
  assigned_purchase_link_id?: number | null;
  assigned_purchase_link_url?: string | null;
  assigned_purchase_links?: Array<{ optionLabel?: string; linkId?: number | null; url?: string }> | null;
  link_assigned_at?: string | null;
  link_updated_at?: string | null;
}

interface AssignedLinkRow {
  optionLabel: string;
  linkId: number | null;
  url: string;
}

/** 옵션별 여러 링크 배정(assigned_purchase_links)이 있으면 그 목록을, 없으면 단일 배정 링크를 반환한다. */
export function getAssignedPurchaseLinkRows(data: AssignedPurchaseLinkData | null | undefined): AssignedLinkRow[] {
  if (!data) return [];
  const multi = Array.isArray(data.assigned_purchase_links)
    ? data.assigned_purchase_links
        .filter((item) => typeof item?.url === 'string' && item.url.trim())
        .map((item) => ({ optionLabel: item.optionLabel || '', linkId: item.linkId ?? null, url: String(item.url).trim() }))
    : [];
  if (multi.length > 0) return multi;
  const url = data.assigned_purchase_link_url?.trim();
  if (!url) return [];
  return [{ optionLabel: data.assigned_option_label || '', linkId: data.assigned_purchase_link_id ?? null, url }];
}

const DATE_FORMAT = new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit' });

function formatDate(value?: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : DATE_FORMAT.format(date);
}

interface AssignedPurchaseLinkInfoProps {
  data: AssignedPurchaseLinkData | null | undefined;
  title?: string;
  /** 배정일·변경일 표시 여부 */
  showDates?: boolean;
  className?: string;
}

export function AssignedPurchaseLinkInfo({ data, title = '구매 정보', showDates = false, className }: AssignedPurchaseLinkInfoProps) {
  const rows = getAssignedPurchaseLinkRows(data);
  const optionOnly = rows.length === 0 ? data?.assigned_option_label?.trim() : '';
  if (rows.length === 0 && !optionOnly) return null;

  const assignedAt = showDates ? formatDate(data?.link_assigned_at) : null;
  const updatedAt = showDates ? formatDate(data?.link_updated_at) : null;

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success('구매링크를 복사했습니다.');
    } catch {
      toast.error('복사에 실패했습니다.');
    }
  };

  return (
    <section className={cn('rounded-lg border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs', className)}>
      <p className="mb-1.5 font-semibold text-gray-800">{title}</p>
      {optionOnly ? (
        <p className="text-gray-700">확정 옵션 · {optionOnly} <span className="text-gray-400">(개별 배정 링크 없음)</span></p>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((row, index) => (
            <li key={`${row.url}-${index}`} className="min-w-0">
              <p className="font-semibold text-gray-700">
                {row.optionLabel || '확정 옵션 없음'}
                {row.linkId ? <span className="ml-1 font-normal text-gray-500">· 링크 #{row.linkId}</span> : null}
              </p>
              <div className="mt-0.5 flex items-start gap-1.5">
                <a href={row.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-w-0 items-start gap-1 break-all text-blue-600 underline">
                  <ExternalLink className="mt-0.5 h-3 w-3 shrink-0" />{row.url}
                </a>
                <button type="button" onClick={() => copyUrl(row.url)} className="shrink-0 rounded p-0.5 text-gray-500 hover:bg-gray-200 hover:text-gray-800" aria-label="구매링크 복사">
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {(assignedAt || updatedAt) && (
        <p className="mt-1.5 text-gray-500">
          {assignedAt && `배정일 ${assignedAt}`}
          {updatedAt && updatedAt !== assignedAt && `${assignedAt ? ' · ' : ''}변경일 ${updatedAt}`}
        </p>
      )}
    </section>
  );
}

export default AssignedPurchaseLinkInfo;
