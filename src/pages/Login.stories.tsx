import { http, HttpResponse } from "msw"
import { MemoryRouter, Route, Routes } from "react-router-dom"
import { expect, userEvent, within } from "storybook/test"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { ToastProvider } from "../components/ToastProvider"
import PrivateRoute from "../components/PrivateRoute"
import { AuthProvider } from "../contexts/AuthContext"
import type { Article } from "../models/articles"
import type { User } from "../models/users"
import Dashboard from "./Dashboard"
import Login from "./Login"

const admin: User = {
    id: "admin-1",
    email: "admin@example.com",
    first_name: "Camille",
    last_name: "Bernard",
    is_active: true,
    is_staff: true,
}

const articles: Article[] = [
    {
        id: 1,
        title: "Article 1",
        content: "Contenu de l'article 1",
        author: admin,
        slug: "article-1",
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
    },
]

const users: User[] = [
    {
        id: "user-1",
        email: "user@example.com",
        first_name: "Jean",
        last_name: "Dupont",
        is_active: true,
        is_staff: false,
    },
    {
        id: "user-2",
        email: "user2@example.com",
        first_name: "Marie",
        last_name: "Leroy",
        is_active: true,
        is_staff: false,
    },
]

function LoginJourney() {
    return (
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

const meta = {
    title: "Flows/Admin login and dashboard",
    component: LoginJourney,
    parameters: {
        msw: [
            http.post(/\/users\/login\/$/, () =>
                HttpResponse.json({
                    message: "Connexion réussie.",
                    user: admin,
                    access: "storybook-access-token",
                })
            ),
            http.get(/\/api\/admin\/users\/$/, () => HttpResponse.json(users)),
            http.get(/\/articles\/$/, () => HttpResponse.json(articles)),
        ],
    },
} satisfies Meta<typeof LoginJourney>

export default meta
type Story = StoryObj<typeof meta>

export const AdminLoginAndNavigation: Story = {
    beforeEach: () => {
        sessionStorage.clear()
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        await userEvent.type(canvas.getByLabelText("Email"), admin.email)
        await userEvent.type(canvas.getByLabelText("Mot de passe"), "storybook-password")
        await userEvent.click(canvas.getByRole("button", { name: "Se connecter" }))

        expect(await canvas.findByRole("heading", { name: "Mon profil" })).toBeTruthy()

        await userEvent.click(canvas.getByRole("button", { name: "Administration" }))
        expect(await canvas.findByRole("heading", { name: "Administration" })).toBeTruthy()
        const usersTable = await canvas.findByRole("table")
        expect(within(usersTable).getAllByRole("row")).toHaveLength(3)
        expect(within(usersTable).getByText("Jean Dupont")).toBeTruthy()
        expect(within(usersTable).getByText("Marie Leroy")).toBeTruthy()

        await userEvent.click(canvas.getByRole("tab", { name: "Articles" }))
        const articlesTable = await canvas.findByRole("table")
        expect(within(articlesTable).getAllByRole("row")).toHaveLength(2)
        expect(within(articlesTable).getByText("Article 1")).toBeTruthy()
    },
}

export const AdminApprovesPendingUser: Story = {
    beforeEach: ({ msw }) => {
        sessionStorage.clear()
        let pendingUser: User = {
            id: "pending-1",
            email: "elodie@example.com",
            first_name: "Élodie",
            last_name: "Martin",
            is_active: false,
            is_staff: false,
        }

        msw.use(
            http.get(/\/api\/admin\/users\/$/, () => HttpResponse.json([pendingUser])),
            http.patch(/\/api\/admin\/users\/pending-1\/$/, async ({ request }) => {
                const updates = await request.json() as { is_active?: boolean }
                pendingUser = { ...pendingUser, ...updates }
                return HttpResponse.json(pendingUser)
            }),
        )
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        await userEvent.type(canvas.getByLabelText("Email"), admin.email)
        await userEvent.type(canvas.getByLabelText("Mot de passe"), "storybook-password")
        await userEvent.click(canvas.getByRole("button", { name: "Se connecter" }))
        await canvas.findByRole("heading", { name: "Mon profil" })

        await userEvent.click(canvas.getByRole("button", { name: "Administration" }))
        await userEvent.click(await canvas.findByRole("button", { name: "1 validation(s) en attente" }))

        const dialog = within(await within(document.body).findByRole("dialog"))
        await userEvent.click(dialog.getByRole("checkbox"))
        await userEvent.click(dialog.getByRole("button", { name: "Valider la sélection (1)" }))

        expect(await canvas.findByText("1 utilisateur(s) validé(s).")).toBeTruthy()
        expect(await canvas.findByText("Aucune validation en attente.")).toBeTruthy()
        const usersTable = await canvas.findByRole("table")
        expect(within(usersTable).getByText("Élodie Martin")).toBeTruthy()
        expect(within(usersTable).getByText("Validé")).toBeTruthy()
    },
}

export const AdminApprovalFailure: Story = {
    beforeEach: ({ msw }) => {
        sessionStorage.clear()
        const pendingUser: User = {
            id: "pending-1",
            email: "elodie@example.com",
            first_name: "Élodie",
            last_name: "Martin",
            is_active: false,
            is_staff: false,
        }

        msw.use(
            http.get(/\/api\/admin\/users\/$/, () => HttpResponse.json([pendingUser])),
            http.patch(/\/api\/admin\/users\/pending-1\/$/, () =>
                HttpResponse.json(
                    { message: "Validation refusée par le serveur." },
                    { status: 500 }
                )
            ),
        )
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        await userEvent.type(canvas.getByLabelText("Email"), admin.email)
        await userEvent.type(canvas.getByLabelText("Mot de passe"), "storybook-password")
        await userEvent.click(canvas.getByRole("button", { name: "Se connecter" }))
        await canvas.findByRole("heading", { name: "Mon profil" })

        await userEvent.click(canvas.getByRole("button", { name: "Administration" }))
        await userEvent.click(await canvas.findByRole("button", { name: "1 validation(s) en attente" }))

        const dialog = within(await within(document.body).findByRole("dialog"))
        await userEvent.click(dialog.getByRole("checkbox"))
        await userEvent.click(dialog.getByRole("button", { name: "Valider la sélection (1)" }))

        expect(await canvas.findByText(/0 utilisateur\(s\) validé\(s\), 1 échec\(s\)\. Validation refusée par le serveur\./)).toBeTruthy()
        expect(await within(document.body).findByRole("heading", { name: "Validations en attente" })).toBeTruthy()
        expect(within(await within(document.body).findByRole("dialog", { name: "Validations en attente" })).getByRole("checkbox")).toBeChecked()
        expect(await canvas.findByText("1 validation(s) en attente")).toBeTruthy()
        expect(await canvas.findByText("En attente")).toBeTruthy()
    },
}

export const AdminListLoadingFailure: Story = {
    beforeEach: ({ msw }) => {
        sessionStorage.clear()
        let articleRequests = 0

        msw.use(
            http.get(/\/api\/admin\/users\/$/, () =>
                HttpResponse.json({ message: "Service utilisateurs indisponible." }, { status: 500 })
            ),
            http.get(/\/articles\/$/, () => {
                articleRequests += 1
                if (articleRequests === 1) {
                    return HttpResponse.json(articles)
                }
                return HttpResponse.json(
                    { message: "Service articles indisponible." },
                    { status: 500 }
                )
            }),
        )
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        await userEvent.type(canvas.getByLabelText("Email"), admin.email)
        await userEvent.type(canvas.getByLabelText("Mot de passe"), "storybook-password")
        await userEvent.click(canvas.getByRole("button", { name: "Se connecter" }))
        await canvas.findByText(articles[0].title)

        await userEvent.click(canvas.getByRole("button", { name: "Administration" }))
        expect(await canvas.findByText("Erreur lors du chargement des utilisateurs.")).toBeTruthy()
        expect(await canvas.findByText("Aucun utilisateur.")).toBeTruthy()

        await userEvent.click(canvas.getByRole("tab", { name: "Articles" }))
        expect(await canvas.findByText("Erreur lors du chargement des articles.")).toBeTruthy()
        expect(await canvas.findByText("Aucun article.")).toBeTruthy()
    },
}

export const AdminLoginWithTwoFactor: Story = {
    beforeEach: ({ msw }) => {
        sessionStorage.clear()
        const twoFactorAdmin: User = { ...admin, is_two_factor_enabled: true }

        msw.use(
            http.post(/\/users\/login\/$/, () =>
                HttpResponse.json({
                    requires_2fa: true,
                    two_factor_token: "storybook-two-factor-token",
                    user: twoFactorAdmin,
                })
            ),
            http.post(/\/users\/2fa\/verify-login\/$/, async ({ request }) => {
                const body = await request.json() as {
                    two_factor_token: string
                    code: string
                }

                if (
                    body.two_factor_token !== "storybook-two-factor-token" ||
                    body.code !== "123456"
                ) {
                    return HttpResponse.json(
                        { message: "Code de vérification invalide." },
                        { status: 400 }
                    )
                }

                return HttpResponse.json({
                    message: "Connexion réussie.",
                    user: twoFactorAdmin,
                    access: "storybook-two-factor-access-token",
                })
            }),
        )
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)

        await userEvent.type(canvas.getByLabelText("Email"), admin.email)
        await userEvent.type(canvas.getByLabelText("Mot de passe"), "storybook-password")
        await userEvent.click(canvas.getByRole("button", { name: "Se connecter" }))

        expect(await canvas.findByRole("heading", { name: "Vérification en deux étapes" })).toBeTruthy()
        expect(canvas.queryByRole("heading", { name: "Mon profil" })).toBeNull()

        const codeInput = canvas.getByLabelText("Code de vérification")
        await userEvent.type(codeInput, "12a3456")
        expect(codeInput).toHaveValue("123456")
        await userEvent.click(canvas.getByRole("button", { name: "Vérifier le code" }))

        expect(await canvas.findByRole("heading", { name: "Mon profil" })).toBeTruthy()
        expect(sessionStorage.getItem("access")).toBe("storybook-two-factor-access-token")
        expect(await canvas.findByRole("button", { name: "Administration" })).toBeTruthy()
    },
}
