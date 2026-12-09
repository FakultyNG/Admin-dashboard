import { roboto_400, roboto_500 } from "@/config/fonts";
import Image from "next/image";
import { CustomInput } from "./AppLayout";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { broadcastNotification } from "@/api/notification.api";
import { toast } from "react-toastify";
import PosterUploadGuide from "./PosterUploadGuide";
import { getAllUsers } from "@/api/userRPSlice";
import { IUser } from "@/types/api/users.types";

type BackProps = {
    onBack : () => void
}

const audiences = [
    {value: "all", label: "Everyone", help: "All users who allow notifications."},
    {value: "selected", label: "Selected users", help: "Choose one or more users by name or email."},
] as const;

export default function ModalNotificationBox ({onBack} : BackProps) {
    const [title, setTitle] = useState("");
    const [message, setMessage] = useState("");
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [isSending, setIsSending] = useState(false);
    const [audience, setAudience] = useState<"all" | "selected">("all");
    const [users, setUsers] = useState<IUser[]>([]);
    const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
    const [userSearch, setUserSearch] = useState("");
    const [usersLoading, setUsersLoading] = useState(false);

    useEffect(() => {
      if (audience !== "selected" || users.length > 0) return;
      setUsersLoading(true);
      void getAllUsers({limit: 100, page: 1})
        .then(response => {
          if (response.ok && response.data) setUsers(response.data.data);
          else toast(response.data?.message || "Could not load users", {type: "error"});
        })
        .catch(() => toast("Could not load users", {type: "error"}))
        .finally(() => setUsersLoading(false));
    }, [audience, users.length]);

    const filteredUsers = useMemo(() => {
      const query = userSearch.trim().toLowerCase();
      if (!query) return users;
      return users.filter(user =>
        `${user.fullname} ${user.email}`.toLowerCase().includes(query),
      );
    }, [userSearch, users]);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file && file.type.startsWith('image/')) {
      setImageFile(file)
      const reader = new FileReader()
      reader.onloadend = () => {
        setImagePreview(reader.result as string)
      }
      reader.readAsDataURL(file)
    } else {
      setImageFile(null)
      setImagePreview(null)
    }
  }

    const handleSend = async () => {
      if (!title.trim() || !message.trim() || isSending) return;
      if (audience === "selected" && selectedUserIds.length === 0) {
        toast("Select at least one user", {type: "error"});
        return;
      }

      try {
        setIsSending(true);
        const response = await broadcastNotification({
          title: title.trim(),
          body: message.trim(),
          photo: imageFile,
          audience,
          selectedUserIds,
        });

        if (!response.ok) {
          toast(response.data?.message || "Could not send notification", { type: "error" });
          return;
        }

        toast(response.data?.message || "Notification broadcast sent", { type: "success" });
        onBack();
      } catch (error) {
        toast(error instanceof Error ? error.message : "Could not send notification", {
          type: "error",
        });
      } finally {
        setIsSending(false);
      }
    };

    return (
        <>
        <AnimatePresence>
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 px-4">
            <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="broadcast-title"
            className="z-[9999] max-h-[90dvh] w-full max-w-[560px] overflow-y-auto rounded-2xl border border-white/10 bg-[#171b24] p-5 shadow-2xl sm:p-7">
                <button
                type="button"
                onClick={onBack}
                className="ml-auto grid h-9 w-9 place-items-center rounded-lg border border-white/10 bg-white/[0.04] hover:bg-white/[0.08]"
                >
                <Image src={'/closeIcon.svg'} alt="close" width={18} height={18}/>
                </button>

                <div className="mx-auto w-full">
                <h2 id="broadcast-title" className="mb-6 text-xl font-semibold text-white">Create broadcast</h2>
                <label htmlFor="audience" className={`${roboto_500.className} mb-2 block text-xs font-medium text-slate-400`}>
                    AUDIENCE *
                </label>
                <select
                    id="audience"
                    value={audience}
                    onChange={event => {
                      const value = event.target.value as "all" | "selected";
                      setAudience(value);
                      if (value === "all") setSelectedUserIds([]);
                    }}
                    className="h-11 w-full rounded-lg border border-white/10 bg-[#10131a] px-3 text-sm text-white outline-none focus:border-red"
                >
                    {audiences.map(option => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                </select>
                <p className="mb-5 mt-2 text-xs leading-5 text-slate-400">
                    {audience === "all" ? audiences[0].help : "Choose one or more users by name or email."}
                </p>
                {audience === "selected" && (
                  <div className="mb-5 rounded-lg border border-white/10 bg-[#10131a] p-3">
                    <input
                      value={userSearch}
                      onChange={event => setUserSearch(event.target.value)}
                      placeholder="Search users by name or email"
                      className="mb-2 h-10 w-full rounded border border-white/10 bg-transparent px-3 text-sm text-white outline-none"
                    />
                    <div className="max-h-40 space-y-1 overflow-y-auto">
                      {usersLoading && <p className="text-xs text-slate-400">Loading users…</p>}
                      {!usersLoading && filteredUsers.map(user => {
                        const checked = selectedUserIds.includes(user._id);
                        return (
                          <label key={user._id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-xs text-white hover:bg-white/[0.06]">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => setSelectedUserIds(previous => checked ? previous.filter(id => id !== user._id) : [...previous, user._id])}
                            />
                            <span className="min-w-0 truncate">{user.fullname} · {user.email}</span>
                          </label>
                        );
                      })}
                      {!usersLoading && filteredUsers.length === 0 && <p className="text-xs text-slate-400">No users found.</p>}
                    </div>
                    <p className="mt-2 text-[11px] text-slate-500">{selectedUserIds.length} selected</p>
                  </div>
                )}
                <label htmlFor="title" className={`${roboto_500.className} mb-2 block text-xs font-medium text-slate-400`}>
                    TITLE *
                </label>
                <CustomInput
                    required
                    type="text"
                    placeholder=""
                    value={title}
                    onChange={e => setTitle(e.target.value)}
                    id="title"
                    className="w-full text-sm py-2 mt-2 border border-border_grey rounded-sm"
                />

                <div className="mt-4 w-full">
                    <label className="text-grey_800 pl-2">Upload Landscape Image</label>
                    <PosterUploadGuide orientation="landscape" className="pl-2" />
                    <div className="flex items-center border border-border_grey px-2 py-2 mt-2 gap-2">
                        <span className="text-sm bg-grey_3 font-[500] px-3 py-1 rounded-sm whitespace-nowrap">
                            Choose file
                        </span>
                        <label className="cursor-pointer text-sm px-2 py-1 text-black">
                            <input
                            type="file"
                            accept="image/*"
                            onChange={handleFileChange}
                            className="border-none outline-none cursor-pointer w-[101px]"
                            />
                        </label>
                        <span className="min-w-0 flex-1 truncate text-xs text-slate-400">
                            {imageFile?.name || "Optional image"}
                        </span>
                    </div>
                </div>

                {imagePreview && (
                    <img
                    src={imagePreview}
                    alt="Preview"
                    className="mt-4 w-full max-w-[256px] h-auto rounded shadow"
                    />
                )}

                <div className="mt-4">
                    <label className="text-white pl-2">
                    Message <span className="text-grey_800">(300 characters only) *</span>
                    </label>
                    <textarea
                    maxLength={300}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full h-[134px] bg-transparent border border-border_grey outline-none p-3 mt-2"
                    ></textarea>
                </div>

                <button type="button" onClick={handleSend} disabled={!title.trim() || !message.trim() || isSending} className="mt-5 flex h-11 w-full items-center justify-center rounded-xl bg-red text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400">
                    {isSending ? "Sending…" : "Send"}
                </button>
                </div>
            </motion.div>
        </div>
        </AnimatePresence>
        </>
    )
}
