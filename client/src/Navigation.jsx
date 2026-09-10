import { useEffect, useState } from "react";

function Navigation() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener("popstate", handlePopState);

    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  return (
    <nav className="main-nav" aria-label="Main navigation">
      <a className={currentPath === "/" ? "active" : ""} href="/">
        Image Generator
      </a>
      <a
        className={currentPath === "/reference" ? "active" : ""}
        href="/reference"
      >
        Reference Tuning
      </a>
    </nav>
  );
}

export default Navigation;