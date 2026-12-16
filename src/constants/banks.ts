// 정산(페이백) 계좌 은행 목록. DB `profiles.bank_name`에는 아래 `name`을 그대로 저장한다.
// 은행 목록·표시 색은 이 파일에서만 정의하고 화면 안에 따로 만들지 않는다.

export interface BankOption {
    name: string;
    /** 은행 표시 원·카드 배경색 (Tailwind 클래스) */
    color: string;
    /** 배경 위 글자색 (Tailwind 클래스) */
    text: string;
}

export interface BankGroup {
    label: string;
    banks: BankOption[];
}

export const BANK_GROUPS: BankGroup[] = [
    {
        label: '시중·인터넷은행',
        banks: [
            { name: 'KB국민은행', color: 'bg-[#ffbc00]', text: 'text-black' },
            { name: '신한은행', color: 'bg-[#003e94]', text: 'text-white' },
            { name: '우리은행', color: 'bg-[#0067ac]', text: 'text-white' },
            { name: '하나은행', color: 'bg-[#008485]', text: 'text-white' },
            { name: 'NH농협은행', color: 'bg-[#00a35c]', text: 'text-white' },
            { name: 'IBK기업은행', color: 'bg-[#0050a1]', text: 'text-white' },
            { name: '카카오뱅크', color: 'bg-[#FEE500]', text: 'text-[#3c1e1e]' },
            { name: '케이뱅크', color: 'bg-[#000000]', text: 'text-white' },
            { name: '토스뱅크', color: 'bg-[#0050FF]', text: 'text-white' },
            { name: 'SC제일은행', color: 'bg-[#004a99]', text: 'text-white' },
            { name: '한국씨티은행', color: 'bg-[#004a99]', text: 'text-white' },
            { name: 'KDB산업은행', color: 'bg-[#0056a4]', text: 'text-white' },
            { name: 'Sh수협은행', color: 'bg-[#0067ac]', text: 'text-white' },
        ],
    },
    {
        label: '지역은행',
        banks: [
            { name: 'iM뱅크', color: 'bg-[#00a0e9]', text: 'text-white' },
            { name: 'BNK부산은행', color: 'bg-[#ed1c24]', text: 'text-white' },
            { name: 'BNK경남은행', color: 'bg-[#ed1c24]', text: 'text-white' },
            { name: '광주은행', color: 'bg-[#0056a4]', text: 'text-white' },
            { name: '전북은행', color: 'bg-[#0056a4]', text: 'text-white' },
            { name: '제주은행', color: 'bg-[#0056a4]', text: 'text-white' },
        ],
    },
    {
        label: '기타 금융기관',
        banks: [
            { name: '지역농축협', color: 'bg-[#00a35c]', text: 'text-white' },
            { name: '지역수협', color: 'bg-[#0067ac]', text: 'text-white' },
            { name: '우체국', color: 'bg-[#ed1c24]', text: 'text-white' },
            { name: '새마을금고', color: 'bg-[#0056a4]', text: 'text-white' },
            { name: '신협', color: 'bg-[#0050a1]', text: 'text-white' },
            { name: '산림조합', color: 'bg-[#00a35c]', text: 'text-white' },
        ],
    },
];

export const BANK_OPTIONS: BankOption[] = BANK_GROUPS.flatMap((group) => group.banks);

export function findBank(name: string | null | undefined): BankOption | undefined {
    if (!name) return undefined;
    const trimmed = name.trim();
    return BANK_OPTIONS.find((bank) => bank.name === trimmed);
}

export function isValidBankName(name: string | null | undefined): boolean {
    return Boolean(findBank(name));
}
