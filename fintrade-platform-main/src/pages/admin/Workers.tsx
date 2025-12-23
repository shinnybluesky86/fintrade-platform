// src/pages/admin/Workers.tsx
import type React from "react";
import { useEffect } from "react";
import { useAdminHeader } from "@/components/admin/herocontext";

const Workers: React.FC = () => {
  const { resetHero } = useAdminHeader();

  useEffect(() => {
    // Ensure dashboard 'under' content is cleared
    resetHero();
  }, [resetHero]);

  return (
    <div>
      {/* Your Workers content here */}
      Workers page
    </div>
  );
};

export default Workers;
