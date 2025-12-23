import type React from "react";

const Footer: React.FC = () => {
  return (
    <footer className="bg-black text-gray-400 py-6 text-center border-t border-neutral-800">
      <p>© {new Date().getFullYear()} FinTrade. All rights reserved.</p>
    </footer>
  );
};

export default Footer;
