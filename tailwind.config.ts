import type { Config } from "tailwindcss";

const config: Config = {
    darkMode: ["class"],
    content: [
        "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
        "./src/constants/**/*.{js,ts}",
    ],
    theme: {
        container: {
            center: true,
            padding: "2rem",
            screens: {
                "2xl": "1400px",
            },
        },
        extend: {
            // 디자인 기준(docs/rules/design.md 3절): 글꼴 Pretendard 하나, 굵기 400·500·600·700, 글자 7단계.
            fontFamily: {
                sans: ['Pretendard', '-apple-system', 'BlinkMacSystemFont', 'Apple SD Gothic Neo', 'Malgun Gothic', 'sans-serif'],
                serif: ['var(--font-noto-serif-kr)', 'serif'],
            },
            // 800·900은 쓰지 않는다. 기존 font-extrabold·font-black은 700으로 통일.
            fontWeight: {
                extrabold: '700',
                black: '700',
            },
            // 기본 단계(xs 12·sm 14·base 16·lg 18·xl 20·2xl 24) 사이 빈 단계만 추가.
            fontSize: {
                '2xs': ['0.6875rem', { lineHeight: '1rem' }],        // 11px 최소
                'body-sm': ['0.8125rem', { lineHeight: '1.25rem' }],  // 13px 보조
                'cta': ['0.9375rem', { lineHeight: '1.25rem' }],      // 15px 주요 버튼(Button lg·bottom 전용)
            },
            colors: {
                border: "hsl(var(--border))",
                input: "hsl(var(--input))",
                ring: "hsl(var(--ring))",
                background: "hsl(var(--background))",
                foreground: "hsl(var(--foreground))",
                primary: {
                    DEFAULT: "hsl(var(--primary))",
                    foreground: "hsl(var(--primary-foreground))",
                    light: "#fb7185",
                    dark: "#e11d48",
                },
                secondary: {
                    DEFAULT: "hsl(var(--secondary))",
                    foreground: "hsl(var(--secondary-foreground))",
                },
                destructive: {
                    DEFAULT: "hsl(var(--destructive))",
                    foreground: "hsl(var(--destructive-foreground))",
                },
                muted: {
                    DEFAULT: "hsl(var(--muted))",
                    foreground: "hsl(var(--muted-foreground))",
                },
                accent: {
                    DEFAULT: "hsl(var(--accent))",
                    foreground: "hsl(var(--accent-foreground))",
                    hover: "#f59e0b",
                },
                popover: {
                    DEFAULT: "hsl(var(--popover))",
                    foreground: "hsl(var(--popover-foreground))",
                },
                card: {
                    DEFAULT: "hsl(var(--card))",
                    foreground: "hsl(var(--card-foreground))",
                },
                surface: "#ffffff",
                text: {
                    main: "#4a044e",
                    secondary: "#831843",
                },
                brand: {
                    daon: {
                        start: "#ff385c",
                        end: "hsl(var(--primary))",
                    },
                    view: {
                        blue: "#2563eb",
                        violet: "#7c3aed",
                        indigo: "#4f46e5",
                    }
                }
            },
            borderRadius: {
                btn: '8px', // 버튼 모서리(docs/rules/design.md 3절)
                lg: "var(--radius)",
                md: "calc(var(--radius) - 2px)",
                sm: "calc(var(--radius) - 4px)",
            },
            animation: {
                "accordion-down": "accordion-down 0.2s ease-out",
                "accordion-up": "accordion-up 0.2s ease-out",
                "gradient": "gradient 8s linear infinite",
                "blob": "blob 7s infinite",
            },
            keyframes: {
                "accordion-down": {
                    from: { height: "0" },
                    to: { height: "var(--radix-accordion-content-height)" },
                },
                "accordion-up": {
                    from: { height: "var(--radix-accordion-content-height)" },
                    to: { height: "0" },
                },
                "gradient": {
                    "0%, 100%": { backgroundPosition: "0% 50%" },
                    "50%": { backgroundPosition: "100% 50%" },
                },
                "blob": {
                    "0%": { transform: "translate(0px, 0px) scale(1)" },
                    "33%": { transform: "translate(30px, -50px) scale(1.1)" },
                    "66%": { transform: "translate(-20px, 20px) scale(0.9)" },
                    "100%": { transform: "translate(0px, 0px) scale(1)" },
                },
            },
        },
    },
    plugins: [
        require('@tailwindcss/typography'),
        require("tailwindcss-animate"),
    ],
};
export default config;
