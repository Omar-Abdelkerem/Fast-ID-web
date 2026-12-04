# دليل الكود للطلاب — Fast ID Web (`CODE_GUIDE.md`)

أهلاً يا شباب! الدليل ده مكتوب بالعامية المصرية عشان أي حد في الفريق يقدر يفتح أي ملف في المشروع، يفهمه من أول قراية، ويعدل أو يضيف عليه من غير ما يتوه.

كل اللي محتاج تعرفه عشان تفهم المشروع ده هو أساسيات React بس:
`useState`، `useEffect`، `useContext`، `props`، `map`، `async/await`، `try/catch`، `axios`، و`react-router-dom`.
مفيش React Query، مفيش React Hook Form، مفيش Zod، مفيش i18next، مفيش MSW، ومفيش أي سحر أو auto-loading.

---

## 1. خريطة الفولدرات (أي حاجة توصلها في نقرتين)

```text
src/
  main.jsx          نقطة البداية: بيلف التطبيق بالـ 3 Contexts والـ BrowserRouter
  App.jsx           كل الـ Routes بتاعة المشروع في قايمة واحدة واضحة
  api/              ملفات الـ Axios (ملف لكل مجموعة endpoints)
  context/          3 Contexts بس: AuthContext, LanguageContext, ToastContext
  components/       القطع المشتركة الصغيرة (Spinner, Modal, Pagination, StatusBadge, ...)
  layouts/          القوالب الأربعة: PublicLayout, CitizenLayout, AdminLayout, AgentLayout + RoleLayout
  pages/
    public/         الصفحات العامة وصفحات الدخول (Landing, Services, Login, Register, Verify...)
    citizen/        صفحات المواطن (Applications, ApplicationDetail, Apply, Credentials)
    admin/          صفحات الأدمن (Dashboard, ReviewQueue, Services, Deliveries, Staff, Citizens, AuditLogs, Settings)
    agent/          صفحات المندوب (MyDeliveries, DeliveryDetail)
    shared/         صفحات مشتركة لكل المسجلين (Profile, ChangePassword, Notifications)
  utils/            دوال JS عادية (format, validators, nationalId, roles, download)
  locales/          ملفين ترجمة عاديين: ar.js و en.js
  mock/             بيانات تجريبية بتشتغل بس لما VITE_USE_MOCKS=true
  styles/           ملفات الـ CSS (Tailwind + Dark Mode)
```

> **قاعدة ذهبية:** أي صفحة تكبر عن 150 سطر بنقسمها لأجزاء صغيرة في فولدر جنبها بنفس اسمها (مثلاً `pages/citizen/apply/StepDetails.jsx`).

---

## 2. إزاي الصفحة بتحمّل بيانات من الـ API؟

كل صفحة قايمة أو تفاصيل ماشية بنفس النمط البسيط ده:

```jsx
import { useEffect, useState } from "react";
import { getCredentials } from "../../api/credentials";
import Spinner from "../../components/Spinner";
import ErrorMessage from "../../components/ErrorMessage";

export default function Credentials() {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorCode, setErrorCode] = useState("");

  async function loadCredentials() {
    setIsLoading(true);
    setErrorCode("");
    try {
      const result = await getCredentials();
      setItems(result.data);
    } catch (error) {
      setErrorCode(error.code);
    }
    setIsLoading(false);
  }

  useEffect(() => {
    loadCredentials();
  }, []);

  if (isLoading) return <Spinner />;
  if (errorCode) return <ErrorMessage code={errorCode} onRetry={loadCredentials} />;
  return <div>{items.map((item) => <p key={item.id}>{item.number}</p>)}</div>;
}
```

لما تعمل أي عملية تعديل (مثلاً حذف أو إلغاء أو موافقة)، بعد ما الـ `await` ينجح، ببساطة نادي `loadCredentials()` تاني عشان البيانات تتحدث!

---

## 3. إزاي الفورم والـ Validation شغالين؟

بنستعمل controlled inputs عادية بـ `useState` ودالة validation بسيطة قبل ما نبعت للـ API:

```jsx
const [email, setEmail] = useState("");
const [errorText, setErrorText] = useState("");
const [isSubmitting, setIsSubmitting] = useState(false);

async function handleFormSubmit(event) {
  event.preventDefault();
  if (!isValidEmail(email)) {
    setErrorText(t("auth.validation.email"));
    return;
  }
  setIsSubmitting(true);
  try {
    await forgotPassword(email.trim());
    toast.success(t("auth.forgot.sent"));
  } catch (error) {
    setErrorText(t("errors." + error.code));
  }
  setIsSubmitting(false);
}
```

- دوال الفحص الجاهزة موجودة في `src/utils/validators.js` و`src/utils/nationalId.js`.
- **مهم جداً:** عمرنا ما نعرض `error.message` اللي جاي بالإنجليزي من السيرفر؛ دايماً نترجم `error.code` عن طريق `t("errors." + error.code)`.

---

## 4. إزاي الدخول والصلاحيات (Auth & Roles) شغالين؟

1. `src/api/client.js` فيه `axios` واحد بيبعت الكوكي أوتوماتيك (`withCredentials: true`). مفيش أي token بيتخزن في `localStorage`.
2. أول ما التطبيق يفتح، `AuthContext` بيكلم `GET /api/v1/auth/me` عشان يعرف المستخدم مسجّل دخول ولا لأ.
3. لو أي صفحة محتاجة تسجيل دخول أو role معين (`CITIZEN` / `ADMIN` / `AGENT`)، بنلفها بـ `<ProtectedRoute role="...">` في `src/App.jsx`.
4. لو `user.mustChangePassword === true` (مثلاً موظف جديد لسه داخل لأول مرة)، `ProtectedRoute` بيوديه فوراً لـ `/change-password` ومفيش أي إشعارات أو requests تشتغل في الخلفية لحد ما يغير الباسورد.

---

## 5. إزاي تضيف حاجة جديدة في المشروع؟

### أ) إضافة API Endpoint جديد
افتح الملف المناسب في `src/api/` وزود دالة صغيرة:
```js
import apiClient from "./client";

export function getMyNewThing(id) {
  return apiClient.get("/my-things/" + id);
}
```
> لو الـ endpoint عبارة عن `POST` أو `DELETE` من غير body، ابعت `{}` عشان الـ API Contract بيشترط `application/json`.

### ب) إضافة ترجمة جديدة
افتح `src/locales/ar.js` و`src/locales/en.js` وضيف نفس الـ key في الاتنين:
```js
// ar.js
"myPage.title": "عنوان صفحتي",

// en.js
"myPage.title": "My page title",
```
وبعدين شغّل `npm run check:i18n` عشان تتأكد إن الملفين متطابقين 100%.
لو النص فيه متغير زي `{count}`، استبدله في الصفحة بـ `.replace("{count}", count)`.

### ج) إضافة صفحة وRoute جديد
1. اعمل ملف الصفحة في الفولدر الصح تحت `src/pages/` (مثلاً `src/pages/citizen/MyNewPage.jsx`).
2. افتح `src/App.jsx`، اعمل `import` للصفحة، وحط سطر `<Route path="/my-new-page" element={<MyNewPage />} />` جوه الـ Shell المناسب (`PublicShell` / `CitizenShell` / `AdminShell` / `AgentShell` / `SharedShell`).
3. لو عايز تضيفها في القايمة الجانبية، ضيف سطر في `citizenLinks` أو `adminLinks` جوه ملف الـ Layout بتاعها.
