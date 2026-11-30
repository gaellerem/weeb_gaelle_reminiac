import { http, HttpResponse } from "msw"
import { MemoryRouter } from "react-router-dom"
import { expect, userEvent, within } from "storybook/test"
import type { Meta, StoryObj } from "@storybook/react-vite"
import { ToastProvider } from "../components/ToastProvider"
import { AuthProvider } from "../contexts/AuthContext"
import type { Article } from "../models/articles"
import type { User } from "../models/users"
import Dashboard from "./Dashboard"

const currentUser: User = {
    id: "admin-1",
    email: "admin@example.com",
    first_name: "Camille",
    last_name: "Bernard",
    is_active: true,
    is_staff: true,
}

const article: Article = {
    id: 1,
    author: currentUser,
    title: "Mon premier article",
    content: "Un aperçu du contenu de mon premier article.",
    slug: "mon-premier-article",
    created_at: "2026-01-15T10:00:00Z",
    updated_at: "2026-01-15T10:00:00Z",
}

const users: User[] = [
    {
        id: "pending-1",
        email: "elodie@example.com",
        first_name: "Élodie",
        last_name: "Martin",
        is_active: false,
        is_staff: false,
    },
    {
        id: "member-1",
        email: "lucas@example.com",
        first_name: "Lucas",
        last_name: "Petit",
        is_active: true,
        is_staff: false,
    },
]

const apiHandlers = [
    http.get(/\/articles\/$/, () => HttpResponse.json([article])),
    http.get(/\/api\/admin\/users\/$/, () => HttpResponse.json(users)),
]

const meta = {
    title: "Pages/Dashboard",
    component: Dashboard,
    decorators: [
        (Story) => (
            <MemoryRouter>
                <ToastProvider>
                    <AuthProvider>
                        <Story />
                    </AuthProvider>
                </ToastProvider>
            </MemoryRouter>
        ),
    ],
    parameters: {
        msw: apiHandlers,
    },
} satisfies Meta<typeof Dashboard>

export default meta
type Story = StoryObj<typeof meta>

export const Profile: Story = {
    beforeEach: () => {
        sessionStorage.setItem("user", JSON.stringify(currentUser))
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        expect(await canvas.findByRole("heading", { name: "Mon profil" })).toBeTruthy()
        expect(await canvas.findByText("Mon premier article")).toBeTruthy()
        expect(await canvas.findByRole("heading", { name: "Double authentification" })).toBeTruthy()
    },
}

export const Administration: Story = {
    beforeEach: () => {
        sessionStorage.setItem("user", JSON.stringify(currentUser))
    },
    play: async ({ canvasElement }) => {
        const canvas = within(canvasElement)
        await userEvent.click(canvas.getByRole("button", { name: "Administration" }))

        expect(await canvas.findByRole("heading", { name: "Administration" })).toBeTruthy()
        expect(await canvas.findByText("1 validation(s) en attente")).toBeTruthy()
        expect(await canvas.findByText("Élodie Martin")).toBeTruthy()
    },
}
