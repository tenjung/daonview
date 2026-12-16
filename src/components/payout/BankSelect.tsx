'use client';

import { cn } from '@/lib/utils';
import { BANK_GROUPS, findBank } from '@/constants/banks';

interface BankSelectProps {
    value: string;
    onChange: (bankName: string) => void;
    id?: string;
    className?: string;
    disabled?: boolean;
}

/**
 * 정산(페이백) 계좌 은행 선택. 목록은 `src/constants/banks.ts`의 BANK_GROUPS만 사용한다.
 * 목록에 없는 기존 값이 들어오면 "다시 선택" 안내 항목으로 보여 주고 새로 고르게 한다.
 */
export function BankSelect({ value, onChange, id, className, disabled }: BankSelectProps) {
    const current = value?.trim() || '';
    const isLegacyValue = current !== '' && !findBank(current);

    return (
        <select
            id={id}
            value={isLegacyValue ? '' : current}
            onChange={(e) => onChange(e.target.value)}
            disabled={disabled}
            aria-label="은행 선택"
            className={cn(
                'h-11 w-full rounded-xl border border-input bg-white px-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50',
                !current || isLegacyValue ? 'text-slate-400' : '',
                className,
            )}
        >
            <option value="" disabled>
                {isLegacyValue ? `은행을 다시 선택하세요 (기존: ${current})` : '은행을 선택하세요'}
            </option>
            {BANK_GROUPS.map((group) => (
                <optgroup key={group.label} label={group.label}>
                    {group.banks.map((bank) => (
                        <option key={bank.name} value={bank.name} className="text-slate-900">
                            {bank.name}
                        </option>
                    ))}
                </optgroup>
            ))}
        </select>
    );
}
