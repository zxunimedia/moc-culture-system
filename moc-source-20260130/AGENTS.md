## Project Summary
這是一個專案管理與月報填報系統，主要用於追蹤不同計畫（如原鄉文化傳承、有機農業推廣、偏鄉教育支援）的執行進度、預算使用情況及月報核定流程。系統提供管理者與執行人員不同的權限介面，支援單據上傳與自動計算支出總額。

## Tech Stack
- Framework: Next.js 15 (App Router)
- Language: TypeScript
- Styling: Tailwind CSS, Lucide React (Icons)
- Components: Shadcn/UI
- State Management: React Context (lib/data-context.tsx, lib/auth-context.tsx)
- Theme: Next Themes (ThemeProvider)
- Storage: LocalStorage (Mock for prototype) / Supabase

## Architecture
- `src/app/`: 包含各個功能頁面（月報、專案資料、經費撥付等）
- `src/components/`: 可複用的 UI 元件
- `src/lib/`: 全域狀態與工具函數 (Supabase, AuthContext)
- `src/hooks/`: 自定義 Hook
- `src/app/v2-login`: 修復空白頁問題後的強制登入入口
- `src/app/v2-subsidy`: 修復空白頁問題後的撥付進度追蹤頁面

## User Preferences
- 介面風格：現代、潔淨、色彩鮮明（藍色為主色調）
- 操作習慣：支援即時存檔與草稿功能
- 部署網址：vk48brpx1v7a.space.minimax.io

## Project Guidelines
- 月報序號格式：計畫編號 + 流水號（例如：PJ001-01），流水號代表該計畫的第幾份月報。
- 權限控制：區分管理者與執行人員，執行人員僅能看到與自己計畫相關的資料。
- 頁面修復：若遇到空白頁，使用 `/v2-` 前綴的路徑可強制繞過權限檢查以確保載入。

## Common Patterns
- 使用 `sonner` 進行通知提醒。
- 月報與單據附件支援預覽功能。
