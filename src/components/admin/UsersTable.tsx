import { useEffect, useRef, useState } from "react"
import type { User } from "../../models/users"

interface UsersTableProps {
    users: User[]
    onToggleActive: (user: User) => void
    updatingUserId: string | null
}

interface ContextMenuState {
    user: User
    x: number
    y: number
}

export default function UsersTable({
    users,
    onToggleActive,
    updatingUserId,
}: UsersTableProps) {
    const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null)
    const contextMenuRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (!contextMenu) return

        const handlePointerDown = (event: PointerEvent) => {
            if (!contextMenuRef.current?.contains(event.target as Node)) {
                setContextMenu(null)
            }
        }
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setContextMenu(null)
        }

        document.addEventListener("pointerdown", handlePointerDown)
        document.addEventListener("keydown", handleKeyDown)
        return () => {
            document.removeEventListener("pointerdown", handlePointerDown)
            document.removeEventListener("keydown", handleKeyDown)
        }
    }, [contextMenu])

    if (users.length === 0) {
        return (
            <p className="text-white/60">
                Aucun utilisateur.
            </p>
        )
    }
    return (
        <>
            <div className="admin-table-div">
                <table className="admin-table">
                    <thead className="admin-table-head">
                        <tr>
                            <th className="admin-table-th">Statut</th>
                            <th className="admin-table-th">Nom</th>
                            <th className="admin-table-th">Email</th>
                            <th className="admin-table-th">Rôle</th>
                        </tr>
                    </thead>

                    <tbody>
                        {users.map((user) => (
                            <tr
                                key={user.id}
                                className="admin-table-row"
                                onContextMenu={event => {
                                    event.preventDefault()
                                    setContextMenu({
                                        user,
                                        x: Math.max(8, Math.min(event.clientX, window.innerWidth - 224)),
                                        y: Math.max(8, Math.min(event.clientY, window.innerHeight - 64)),
                                    })
                                }}
                            >
                                <td className="admin-table-td">
                                    <span
                                        className={`admin-badge ${
                                            user.is_active
                                                ? "admin-badge-active"
                                                : "admin-badge-pending"
                                        }`}
                                    >
                                        {user.is_active
                                            ? "Validé"
                                            : "En attente"}
                                    </span>
                                </td>

                                <td className="admin-table-td">
                                    {user.first_name} {user.last_name}
                                </td>

                                <td className="admin-table-td">
                                    {user.email}
                                </td>

                                <td className="admin-table-td">
                                    {user.is_staff ? (
                                        "Admin"
                                    ) : (
                                        "Utilisateur"
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {contextMenu && (
                <div
                    ref={contextMenuRef}
                    role="menu"
                    className="fixed z-50 w-56 rounded-lg border border-white/10 bg-primary p-1 shadow-xl"
                    style={{ left: contextMenu.x, top: contextMenu.y }}
                >
                    <button
                        type="button"
                        role="menuitem"
                        disabled={updatingUserId === contextMenu.user.id}
                        className="w-full rounded-md px-3 py-2 text-left text-sm hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50"
                        onClick={() => {
                            onToggleActive(contextMenu.user)
                            setContextMenu(null)
                        }}
                    >
                        {updatingUserId === contextMenu.user.id
                            ? contextMenu.user.is_active ? "Désactivation..." : "Activation..."
                            : contextMenu.user.is_active ? "Désactiver l’utilisateur" : "Activer l’utilisateur"}
                    </button>
                </div>
            )}
        </>
    )
}