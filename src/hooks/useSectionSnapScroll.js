import { useEffect, useRef } from "react";

const sectionIds = ["home", "distribution", "about", "releases", "collaboration"];

export function useSectionSnapScroll() {
  const activeIndexRef = useRef(0);
  const isAnimatingRef = useRef(false);

  useEffect(() => {
    const getSections = () =>
      sectionIds
        .map((id) => document.getElementById(id))
        .filter((section) => Boolean(section));

    const syncActiveSection = () => {
      const sections = getSections();
      const viewportMiddle = window.scrollY + window.innerHeight / 2;
      const closestIndex = sections.reduce((closest, section, index) => {
        const currentDistance = Math.abs(
          section.offsetTop + section.offsetHeight / 2 - viewportMiddle
        );
        const closestDistance = Math.abs(
          sections[closest].offsetTop + sections[closest].offsetHeight / 2 - viewportMiddle
        );

        return currentDistance < closestDistance ? index : closest;
      }, 0);

      activeIndexRef.current = closestIndex;
    };

    const unlockScroll = () => {
      window.setTimeout(() => {
        isAnimatingRef.current = false;
        syncActiveSection();
      }, 700);
    };

    const handleWheel = (event) => {
      if (Math.abs(event.deltaY) < 2 || event.ctrlKey || event.metaKey) {
        return;
      }

      const sections = getSections();
      if (sections.length === 0) {
        return;
      }

      event.preventDefault();

      if (isAnimatingRef.current) {
        return;
      }

      syncActiveSection();
      const direction = event.deltaY > 0 ? 1 : -1;
      const nextIndex = Math.min(
        Math.max(activeIndexRef.current + direction, 0),
        sections.length - 1
      );

      if (nextIndex === activeIndexRef.current) {
        return;
      }

      activeIndexRef.current = nextIndex;
      isAnimatingRef.current = true;
      window.scrollTo({
        top: sections[nextIndex].offsetTop,
        behavior: "smooth"
      });
      unlockScroll();
    };

    window.addEventListener("wheel", handleWheel, { capture: true, passive: false });
    window.addEventListener("scroll", syncActiveSection, { passive: true });
    syncActiveSection();

    return () => {
      window.removeEventListener("wheel", handleWheel, { capture: true });
      window.removeEventListener("scroll", syncActiveSection);
    };
  }, []);
}
