/** @type {import('tailwindcss').Config} */
export default {
    darkMode: 'class',
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                premium: {
                    blue: "#0F172A", // Dark Slate Blue
                    accent: "#3B82F6", // Professional Blue
                    gold: "#D4AF37", // Chad Treasury Gold
                    red: "#B91C1C", // Chad Flag Red
                    gray: "#F8FAFC", // Light Background Gray
                }
            },
            fontFamily: {
                sans: ['Inter', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
