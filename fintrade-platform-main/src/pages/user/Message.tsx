import type React from "react";
import { useState } from "react";
import { Paperclip, Send } from "lucide-react";

export default function Message() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log({ email, message, file });
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900 dark:bg-black dark:text-white flex items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-2xl space-y-6">
        {/* Heading */}
        <div className="text-center">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            Leave us a message and we will send you an answer via email
          </p>
        </div>

        {/* Email input */}
        <div>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Type your email here"
            required
            className="w-full bg-transparent border-b border-neutral-300 dark:border-neutral-600 text-neutral-900 dark:text-white placeholder-neutral-500 dark:placeholder-neutral-500 focus:outline-none focus:border-yellow-600 py-2"
          />
          <p className="text-xs text-neutral-600 dark:text-neutral-500 mt-1">
            Your email will be used for notification purposes only
          </p>
        </div>

        {/* Message input */}
        <div>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Type your message here ..."
            rows={5}
            required
            className="w-full bg-transparent border-b border-neutral-300 dark:border-neutral-600 text-neutral-900 dark:text-white placeholder-neutral-500 dark:placeholder-neutral-500 focus:outline-none focus:border-yellow-600 py-2 resize-none"
          />
        </div>

        {/* File plus Send row */}
        <div className="flex items-center justify-between">
          <label className="cursor-pointer text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white flex items-center gap-2">
            <Paperclip size={20} />
            <span className="text-sm">{file ? file.name : "Attach file"}</span>
            <input
              type="file"
              className="hidden"
              onChange={(e) =>
                setFile(e.target.files ? e.target.files[0] : null)
              }
            />
          </label>

          <button
            type="submit"
            className="p-3 rounded-full bg-yellow-600 hover:bg-yellow-700 transition-colors text-black"
          >
            <Send size={18} />
          </button>
        </div>
      </form>
    </div>
  );
}
