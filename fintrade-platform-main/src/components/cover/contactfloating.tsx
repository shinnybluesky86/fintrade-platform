import React from "react";
import { Mail, Send, MessageCircle, Headphones } from "lucide-react";

export default function ContactFloating() {
  // tweak links to your real endpoints
  const items = [
    {
      href: "mailto:support@fintrade.example",
      bg: "bg-amber-600",
      Icon: Mail,
      label: "Email",
    },
    {
      href: "https://t.me/fintrade_support",
      bg: "bg-sky-600",
      Icon: Send,
      label: "Telegram",
    },
    {
      href: "https://wa.me/15551234567",
      bg: "bg-green-600",
      Icon: MessageCircle,
      label: "WhatsApp",
    },
    {
      href: "/support",
      bg: "bg-indigo-600",
      Icon: Headphones,
      label: "Support",
    },
  ];

  return (
    <div className="fixed right-4 top-1/2 -translate-y-1/2 z-40 flex flex-col gap-3">
      {items.map(({ href, bg, Icon, label }) => (
        <a
          key={label}
          href={href}
          target={href.startsWith("http") ? "_blank" : undefined}
          rel="noreferrer"
          className={`${bg} w-11 h-11 rounded-full shadow-lg flex items-center justify-center hover:scale-105 transition-transform`}
          aria-label={label}
        >
          <Icon className="w-5 h-5 text-white" />
        </a>
      ))}
    </div>
  );
}
