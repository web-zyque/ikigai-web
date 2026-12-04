import { useRouter } from "next/navigation";
import { useCallback } from "react";

/**
 * Custom hook that wraps Next.js router to ensure scroll to top on navigation
 */
export function useNavigate() {
  const router = useRouter();

  const push = useCallback(
    (href: string, options?: { scroll?: boolean }) => {
      // Scroll to top before navigation if scroll is not explicitly disabled
      if (options?.scroll !== false) {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      }
      router.push(href);
    },
    [router]
  );

  const replace = useCallback(
    (href: string, options?: { scroll?: boolean }) => {
      // Scroll to top before navigation if scroll is not explicitly disabled
      if (options?.scroll !== false) {
        window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      }
      router.replace(href);
    },
    [router]
  );

  return {
    push,
    replace,
    back: router.back,
    forward: router.forward,
    refresh: router.refresh,
    prefetch: router.prefetch,
  };
}
