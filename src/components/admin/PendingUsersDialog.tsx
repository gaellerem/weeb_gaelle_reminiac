import { useState } from "react"
import { Dialog } from "@base-ui/react/dialog"
import type { User } from "../../models/users"

interface PendingUsersDialogProps {
    open: boolean
    users: User[]
    onClose: () => void
    onApprove: (userIds: string[]) => Promise<string[]>
    isSaving: boolean
}

export default function PendingUsersDialog({
    open,
    users,
    onClose,
    onApprove,
    isSaving,
}: PendingUsersDialogProps) {
    const [selectedIds, setSelectedIds] = useState<string[]>([])
    const selectedUsers = users.filter(user => selectedIds.includes(user.id))
    const allSelected = users.length > 0 && selectedUsers.length === users.length

    const toggleUser = (userId: string) => {
        setSelectedIds(currentIds =>
            currentIds.includes(userId)
                ? currentIds.filter(id => id !== userId)
                : [...currentIds, userId]
        )
    }

    const toggleAll = () => {
        setSelectedIds(allSelected ? [] : users.map(user => user.id))
    }

    const handleApprove = async () => {
        const approvedIds = await onApprove(selectedUsers.map(user => user.id))
        setSelectedIds(currentIds => currentIds.filter(id => !approvedIds.includes(id)))
    }

    return (
        <Dialog.Root
            open={open}
            onOpenChange={nextOpen => {
                if (!nextOpen && !isSaving) onClose()
            }}
        >
            <Dialog.Portal>
                <Dialog.Backdrop className="fixed inset-0 z-40 bg-primary/80 backdrop-blur-sm" />
                <Dialog.Popup className="fixed left-1/2 top-1/2 z-50 flex max-h-[85vh] w-full max-w-xl -translate-x-1/2 -translate-y-1/2 flex-col gap-8 overflow-hidden rounded-xl border border-white/10 bg-primary p-10 shadow-xl sm:p-12">
                    <Dialog.Title className="text-2xl font-bold">
                        Validations en attente
                    </Dialog.Title>
                    <Dialog.Description className="text-sm text-bluegray-400">
                        Sélectionnez les utilisateurs à valider.
                    </Dialog.Description>

                    <div className="flex items-center justify-between gap-4">
                        <span className="text-sm text-white/60">
                            {users.length} utilisateur(s) en attente
                        </span>
                        <button
                            type="button"
                            className="secondary_button px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                            onClick={toggleAll}
                            disabled={users.length === 0 || isSaving}
                        >
                            {allSelected ? "Tout désélectionner" : "Tout sélectionner"}
                        </button>
                    </div>

                    <ul className="flex flex-col gap-2 overflow-y-auto">
                        {users.map(user => (
                            <li key={user.id}>
                                <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/10 p-3 hover:bg-white/5">
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.includes(user.id)}
                                        onChange={() => toggleUser(user.id)}
                                        disabled={isSaving}
                                        className="accent-secondary"
                                    />
                                    <span className="flex flex-col">
                                        <span className="font-medium">
                                            {[user.first_name, user.last_name].filter(Boolean).join(" ") || user.email}
                                        </span>
                                        <span className="text-sm text-white/60">{user.email}</span>
                                    </span>
                                </label>
                            </li>
                        ))}
                    </ul>

                    {users.length === 0 && (
                        <p className="text-white/60">Aucune validation en attente.</p>
                    )}

                    <div className="flex justify-end gap-3">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={isSaving}
                            className="btn btn-border-white px-5 py-2 disabled:opacity-50"
                        >
                            Fermer
                        </button>
                        <button
                            type="button"
                            onClick={() => void handleApprove()}
                            disabled={selectedUsers.length === 0 || isSaving}
                            className="btn btn-green px-5 py-2 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {isSaving ? "Validation..." : `Valider la sélection (${selectedUsers.length})`}
                        </button>
                    </div>
                </Dialog.Popup>
            </Dialog.Portal>
        </Dialog.Root>
    )
}
