import { lazy, Suspense } from "react"
import { RouterProvider, createBrowserRouter } from "react-router-dom"
import { AuthProvider } from "./contexts/AuthContext"
import { ToastProvider } from "./components/ToastProvider"
import PrivateRoute from "./components/PrivateRoute"

const Home = lazy(() => import("./pages/Home"))
const Contact = lazy(() => import("./pages/Contact"))
const Login = lazy(() => import("./pages/Login"))
const Blog = lazy(() => import("./pages/Blog"))
const Register = lazy(() => import("./pages/Register"))
const BlogDetail = lazy(() => import("./pages/BlogDetail"))
const BlogForm = lazy(() => import("./pages/BlogForm"))
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"))
const ResetPassword = lazy(() => import("./pages/ResetPassword"))
const Dashboard = lazy(() => import("./pages/Dashboard"))
const NotFound = lazy(() => import("./pages/NotFound"))

// TODO forgot-password, reset-password, profile, 404
const router = createBrowserRouter([
    { path: "/", element: <Home /> },
    { path: "/contact", element: <Contact /> },
    { path: "/login", element: <Login />},
    { path: "/register", element: <Register /> },
    { path: "/blog", element: <Blog /> },
    { path: "/blog/:slug", element: <BlogDetail /> },
    { path: "/blog/new", element: <PrivateRoute><BlogForm/></PrivateRoute> },
    { path: "/blog/:slug/edit", element: <PrivateRoute><BlogForm /></PrivateRoute> },
    { path: "/forgot-password", element: <ForgotPassword />},
    { path: "/reset-password", element: <ResetPassword />},
    { path: "/dashboard", element: <PrivateRoute><Dashboard /></PrivateRoute>},
    { path: "*", element: <NotFound />}
])

export default function App() {
    return (
        <AuthProvider>
            <ToastProvider>
                <Suspense fallback={
                    <div className="flex min-h-screen items-center justify-center bg-primary text-white" role="status">
                        Chargement de la page...
                    </div>
                }>
                    <RouterProvider router={router} />
                </Suspense>
            </ToastProvider>
        </AuthProvider>
    )
}