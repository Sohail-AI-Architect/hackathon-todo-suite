"use client";

import { createContext, useContext, useState, ReactNode, useCallback } from "react";

type Lang = "en" | "ur";

const translations: Record<Lang, Record<string, string>> = {
  en: {
    "app.name": "Task Manager",
    "app.tagline": "Manage Tasks — Stay Organized",
    "app.subtitle": "The modern way to track your progress, stay productive, and never miss a deadline.",
    "hero.badge": "Task Management Reimagined",
    "cta.get-started": "Get Started Free",
    "cta.sign-in": "Sign In",
    "stats.users": "Active Users",
    "stats.tasks": "Tasks Created",
    "stats.uptime": "Uptime",
    "features.title": "Everything you need to stay on track",
    "features.subtitle": "Powerful features designed to help you manage your workflow efficiently.",
    "feature.simple": "Simple Management",
    "feature.simple.desc": "Create, organize, and track tasks with an intuitive interface that gets out of your way.",
    "feature.progress": "Track Progress",
    "feature.progress.desc": "Visualize your productivity with categorized active and completed task views.",
    "feature.secure": "Secure & Private",
    "feature.secure.desc": "Your data is protected with JWT authentication and strict user isolation.",
    "feature.fast": "Lightning Fast",
    "feature.fast.desc": "Built for speed with instant page loads and real-time task updates.",
    "auth.create": "Create Account",
    "auth.welcome": "Welcome Back",
    "auth.start": "Get started with your task management",
    "auth.signin-desc": "Sign in to manage your tasks",
    "auth.email": "Email",
    "auth.password": "Password",
    "auth.confirm": "Confirm Password",
    "auth.no-account": "Don't have an account?",
    "auth.has-account": "Already have an account?",
    "auth.sign-up-link": "Sign up",
    "auth.sign-in-link": "Sign in",
    "auth.signup-btn": "Create Account",
    "auth.signin-btn": "Sign In",
    "auth.loading": "Please wait...",
    "dashboard.new-task": "New Task",
    "dashboard.add-task": "Add Task",
    "dashboard.adding": "Adding...",
    "dashboard.active": "Active",
    "dashboard.completed": "Completed",
    "dashboard.tasks": "tasks",
    "dashboard.task": "task",
    "dashboard.no-tasks": "No tasks yet. Create one above!",
    "dashboard.loading": "Loading tasks...",
    "dashboard.error": "Failed to load tasks",
    "dashboard.logout": "Logout",
    "task.edit": "Edit",
    "task.delete": "Delete",
    "task.save": "Save",
    "task.cancel": "Cancel",
    "task.title-placeholder": "Task title",
    "task.desc-placeholder": "Description (optional)",
    "task.delete-confirm": "Delete this task?",
    "view.grid": "Grid",
    "view.list": "List",
    "theme.dark": "Dark",
    "theme.light": "Light",
    "lang.en": "English",
    "lang.ur": "Urdu",
  },
  ur: {
    "app.name": "ٹاسک مینیجر",
    "app.tagline": "کام منظم کریں — منظم رہیں",
    "app.subtitle": "اپنی پیشرفت کو ٹریک کرنے، مصروف رہنے، اور ڈیڈ لائن کو کبھی نہ چھوڑنے کا جدید طریقہ۔",
    "hero.badge": "ٹاسک مینجمنٹ کو نیا انداز",
    "cta.get-started": "مفت شروع کریں",
    "cta.sign-in": "سائن ان",
    "stats.users": "فعال صارفین",
    "stats.tasks": "ٹاسک بنائے گئے",
    "stats.uptime": "اپ ٹائم",
    "features.title": "ٹریک پر رہنے کے لیے ہر وہ چیز جو آپ کو چاہیے",
    "features.subtitle": "آپ کے ورک فلو کو مؤثر طریقے سے منظم کرنے کے لیے طاقتور فیچرز",
    "feature.simple": "سادہ انتظام",
    "feature.simple.desc": "ایک سادہ انٹرفیس کے ساتھ ٹاسک بنائیں، منظم کریں اور ٹریک کریں۔",
    "feature.progress": "پیشرفت دیکھیں",
    "feature.progress.desc": "فعال اور مکمل شدہ ٹاسک ویوز کے ساتھ اپنی پیداوری کو دیکھیں۔",
    "feature.secure": "محفوظ و پرائیویٹ",
    "feature.secure.desc": "JWT تصدیق اور سخت صارف علیحدگی کے ساتھ آپ کا ڈیٹا محفوظ ہے۔",
    "feature.fast": "تیز رفتار",
    "feature.fast.desc": "فوری پیج لوڈ اور ریئل ٹائم اپ ڈیٹس کے ساتھ تیز رفتاری۔",
    "auth.create": "اکاؤنٹ بنائیں",
    "auth.welcome": "خوش آمدید",
    "auth.start": "اپنے ٹاسک مینجمنٹ کے ساتھ شروع کریں",
    "auth.signin-desc": "اپنے ٹاسک منظم کرنے کے لیے سائن ان کریں",
    "auth.email": "ای میل",
    "auth.password": "پاس ورڈ",
    "auth.confirm": "پاس ورڈ کی تصدیق کریں",
    "auth.no-account": "اکاؤنٹ نہیں ہے؟",
    "auth.has-account": "پہلے سے اکاؤنٹ ہے؟",
    "auth.sign-up-link": "سائن اپ کریں",
    "auth.sign-in-link": "سائن ان کریں",
    "auth.signup-btn": "اکاؤنٹ بنائیں",
    "auth.signin-btn": "سائن ان",
    "auth.loading": "براہ کرم انتظار کریں...",
    "dashboard.new-task": "نیا ٹاسک",
    "dashboard.add-task": "ٹاسک شامل کریں",
    "dashboard.adding": "شامل ہو رہا ہے...",
    "dashboard.active": "فعال",
    "dashboard.completed": "مکمل",
    "dashboard.tasks": "ٹاسکس",
    "dashboard.task": "ٹاسک",
    "dashboard.no-tasks": "ابھی تک کوئی ٹاسک نہیں۔ اوپر ایک بنائیں!",
    "dashboard.loading": "ٹاسک لوڈ ہو رہے ہیں...",
    "dashboard.error": "ٹاسک لوڈ کرنے میں ناکام",
    "dashboard.logout": "لاگ آؤٹ",
    "task.edit": "ترمیم",
    "task.delete": "حذف",
    "task.save": "محفوظ",
    "task.cancel": "منسوخ",
    "task.title-placeholder": "ٹاسک کا عنوان",
    "task.desc-placeholder": "تفصیل (اختیاری)",
    "task.delete-confirm": "کیا یہ ٹاسک حذف کریں؟",
    "view.grid": "گرڈ",
    "view.list": "فہرست",
    "theme.dark": "ڈارک",
    "theme.light": "لائٹ",
    "lang.en": "انگریزی",
    "lang.ur": "اردو",
  },
};

interface LangContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
  dir: "ltr" | "rtl";
}

const LangContext = createContext<LangContextType>({
  lang: "en",
  setLang: () => {},
  t: (k) => k,
  dir: "ltr",
});

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");

  const t = useCallback((key: string): string => {
    return translations[lang]?.[key] ?? translations["en"]?.[key] ?? key;
  }, [lang]);

  const dir = lang === "ur" ? "rtl" : "ltr";

  return (
    <LangContext.Provider value={{ lang, setLang, t, dir }}>
      <div dir={dir}>{children}</div>
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}
