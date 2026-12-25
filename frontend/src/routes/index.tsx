import { createBrowserRouter } from "react-router";
import { RootLayout } from "@/layouts/RootLayout";
import { AuthLayout } from "@/layouts/AuthLayout";
import { RootError } from "@/components/RootError";
import { Feed } from "@/pages/Feed/index";
import { History } from "@/pages/History/index";
import { AddReceipt } from "@/pages/AddReceipt";
import { Stats } from "@/pages/Stats";
import { SignUp } from "@/pages/SignUp";
import { SignIn } from "@/pages/SignIn";
import { ForgotPassword } from "@/pages/ForgetPassword";
import ResetPassword from "@/pages/ResetPassword";
import { Account } from "@/pages/Account";
import { Security } from "@/pages/Account/Security";
import Settings from "@/pages/Account/Settings";

export const router = createBrowserRouter([
  {
    errorElement: <RootError />,
    children: [
      {
        element: <RootLayout />,
        children: [
          { path: "/", Component: Feed },
          { path: "/history", Component: History },
          { path: "/stats", Component: Stats },
          { path: "/account", Component: Account },
          { path: "/account/security", Component: Security },
          { path: "/account/settings", Component: Settings },
          { path: "/add-receipt", Component: AddReceipt },
        ],
      },
      {
        element: <AuthLayout />,
        children: [
          { path: "/signUp", Component: SignUp },
          { path: "/signIn", Component: SignIn },
          { path: "/forgot-password", Component: ForgotPassword },
          { path: "/reset-password", Component: ResetPassword },
        ],
      },
    ],
  },
]);
