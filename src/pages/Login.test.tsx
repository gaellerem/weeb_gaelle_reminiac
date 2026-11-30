import { beforeEach, describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { ToastProvider } from "../components/ToastProvider"
import PrivateRoute from "../components/PrivateRoute"
import { AuthProvider } from "../contexts/AuthContext"
import * as api from "../api/client"
import type { User } from "../models/users"
import Dashboard from "./Dashboard"
import Login from "./Login"

vi.mock("../api/client", () => ({
    confirmTwoFactor: vi.fn(),
    deleteArticle: vi.fn(),
    disableTwoFactor: vi.fn(),
    getArticles: vi.fn(),
    getCurrentUser: vi.fn(),
    getUsers: vi.fn(),
    login: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
    setupTwoFactor: vi.fn(),
    updateUser: vi.fn(),
    verifyTwoFactorLogin: vi.fn(),
}))

const admin: User = {
    id: "admin-1",
    email: "admin@example.com",
    first_name: "Camille",
    last_name: "Bernard",
    is_active: true,
    is_staff: true,
}

function renderLoginFlow() {
    return render(
        <MemoryRouter initialEntries={["/login"]}>
            <ToastProvider>
                <AuthProvider>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route
                            path="/dashboard"
                            element={
                                <PrivateRoute>
                                    <Dashboard />
                                </PrivateRoute>
                            }
                        />
                    </Routes>
                </AuthProvider>
            </ToastProvider>
        </MemoryRouter>
    )
}

describe("Login flow", () => {
    beforeEach(() => {
        vi.resetAllMocks()
        sessionStorage.clear()
        vi.mocked(api.getCurrentUser).mockReturnValue(null)
        vi.mocked(api.getArticles).mockResolvedValue([])
        vi.mocked(api.getUsers).mockResolvedValue([])
    })

    it("shows an API error and stays on login when credentials are rejected", async () => {
        const user = userEvent.setup()
        vi.mocked(api.login).mockRejectedValue(new Error("Email ou mot de passe incorrect."))
        renderLoginFlow()

        await user.type(screen.getByLabelText("Email"), admin.email)
        await user.type(screen.getByLabelText("Mot de passe"), "incorrect")
        await user.click(screen.getByRole("button", { name: "Se connecter" }))

        expect(await screen.findByText("Email ou mot de passe incorrect.")).toBeInTheDocument()
        expect(screen.queryByRole("heading", { name: "Mon profil" })).not.toBeInTheDocument()
    })

    it("keeps the two-factor challenge open when the verification code is rejected", async () => {
        const user = userEvent.setup()
        vi.mocked(api.login).mockResolvedValue({
            requires_2fa: true,
            two_factor_token: "challenge-token",
            user: admin,
        })
        vi.mocked(api.verifyTwoFactorLogin).mockRejectedValue(new Error("Code invalide."))
        renderLoginFlow()

        await user.type(screen.getByLabelText("Email"), admin.email)
        await user.type(screen.getByLabelText("Mot de passe"), "password")
        await user.click(screen.getByRole("button", { name: "Se connecter" }))
        expect(await screen.findByRole("heading", { name: "Vérification en deux étapes" })).toBeInTheDocument()

        await user.type(screen.getByLabelText("Code de vérification"), "123456")
        await user.click(screen.getByRole("button", { name: "Vérifier le code" }))

        expect(await screen.findByText("Code invalide.")).toBeInTheDocument()
        expect(screen.getByRole("heading", { name: "Vérification en deux étapes" })).toBeInTheDocument()
        expect(screen.queryByRole("heading", { name: "Mon profil" })).not.toBeInTheDocument()
    })

    it("lets a regular user reach their profile without loading admin data", async () => {
        const user = userEvent.setup()
        const regularUser: User = {
            id: "user-1",
            email: "user@example.com",
            first_name: "Jean",
            last_name: "Dupont",
            is_active: true,
            is_staff: false,
        }
        vi.mocked(api.login).mockResolvedValue({
            message: "Connexion réussie.",
            user: regularUser,
            access: "user-access-token",
        })
        renderLoginFlow()

        await user.type(screen.getByLabelText("Email"), regularUser.email)
        await user.type(screen.getByLabelText("Mot de passe"), "password")
        await user.click(screen.getByRole("button", { name: "Se connecter" }))

        expect(await screen.findByRole("heading", { name: "Mon profil" })).toBeInTheDocument()
        expect(screen.queryByRole("button", { name: "Administration" })).not.toBeInTheDocument()
        expect(api.getUsers).not.toHaveBeenCalled()
    })
})
