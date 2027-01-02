import { Component, useEffect, useState } from "react";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import About from "./components/About";
import Skills from "./components/Skills";
import Education from "./components/Education";
import Experience from "./components/Experience";
import Projects from "./components/Projects";
import Certificates from "./components/Certificates";
import Contact from "./components/Contact";
import Footer from "./components/Footer";
import ResumeModal from "./components/ResumeModal";
import AdminApp from "./admin/AdminApp";
import { BlogPage, FeaturedPosts, SocialsPage } from "./components/ContentPages";
import { SiteDataProvider, useSiteData } from "./lib/SiteDataContext";

const sectionPaths = { about:"about", skills:"skills", education:"education", experience:"experience", projects:"projects", certificates:"certificates", contact:"contact", home:"home" };
function navigateToPath(path, replace = false) {
  const cleanPath = path === "/home" ? "/" : path;
  if (replace) window.history.replaceState({}, "", cleanPath);
  else window.history.pushState({}, "", cleanPath);
  const pathname = new URL(cleanPath, window.location.origin).pathname;
  const key = pathname === "/" ? "home" : pathname.slice(1);
  const id = sectionPaths[key];
  if (id) requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  window.dispatchEvent(new PopStateEvent("popstate"));
}

class PublicErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error) { console.error("Portfolio render error:", error); }
  render() {
    if (!this.state.error) return this.props.children;
    return <div className="flex min-h-screen items-center justify-center bg-[#0a0a0f] px-6 text-white"><div className="max-w-lg rounded-2xl border border-red-500/20 bg-white/5 p-6 text-center"><h1 className="text-xl font-bold">Content could not be displayed</h1><p className="mt-2 text-sm text-gray-400">The database contains content that this section cannot render yet.</p><button type="button" onClick={() => window.location.reload()} className="mt-5 rounded-xl bg-orange-500 px-5 py-3 font-semibold">Reload site</button></div></div>;
  }
}
function PortfolioApp() {
  const { data, loading: dataLoading, error: dataError, refresh } = useSiteData();
  const [resumeOpen, setResumeOpen] = useState(false);
  const [path, setPath] = useState(window.location.pathname);
  const loading = dataLoading || (!data && !dataError);
  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    const onClick = (event) => {
      const anchor = event.target.closest?.("a[href]");
      if (!anchor || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      // Keep external links, downloads, and explicit new-tab links native.
      if (anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      const url = new URL(anchor.href, window.location.origin);
      if (url.origin !== window.location.origin) return;

      const pathname = url.pathname.replace(/\/+$/, "") || "/";
      const isPortfolioSection = pathname === "/" || Boolean(sectionPaths[pathname.slice(1)]);
      const isContentRoute = pathname === "/blog" || pathname.startsWith("/blog/") || pathname === "/socials";
      if (!isPortfolioSection && !isContentRoute) return;

      event.preventDefault();
      navigateToPath(pathname + url.search + url.hash);
    };
    window.addEventListener("popstate", onPop); document.addEventListener("click", onClick);
    return () => { window.removeEventListener("popstate", onPop); document.removeEventListener("click", onClick); };
  }, []);
  useEffect(() => { const openResume = () => setResumeOpen(true); window.addEventListener("open-resume", openResume); return () => window.removeEventListener("open-resume", openResume); }, []);
  useEffect(() => {
    const title = path.startsWith("/blog/") ? `${decodeURIComponent(path.slice(6)).replace(/-/g," ")} | Shivam Sharma` : path === "/blog" ? "Blog | Shivam Sharma" : path === "/socials" ? "Social Links | Shivam Sharma" : path === "/" ? "Shivam Sharma | Portfolio" : `${path.slice(1).replace(/-/g," ").replace(/\b\w/g, c=>c.toUpperCase())} | Shivam Sharma`;
    document.title = title;
    let description = document.querySelector('meta[name="description"]');
    if (!description) { description = document.createElement("meta"); description.name = "description"; document.head.appendChild(description); }
    description.content = path.startsWith("/blog") ? "Articles, tutorials and project notes by Shivam Sharma." : path === "/socials" ? "Connect with Shivam Sharma across social platforms." : "Shivam Sharma — developer portfolio, projects, skills and experience.";
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) { canonical = document.createElement("link"); canonical.rel = "canonical"; document.head.appendChild(canonical); }
    canonical.href = `${window.location.origin}${path}`;
  }, [path]);
  useEffect(() => {
    if (loading) return;
    if (path.startsWith("/blog") || path === "/socials") {
      window.scrollTo({ top: 0, behavior: "instant" });
      return;
    }
    const id = path === "/" ? "home" : path.slice(1);
    if (sectionPaths[id]) requestAnimationFrame(() => document.getElementById(sectionPaths[id])?.scrollIntoView({ block: "start" }));
  }, [loading, path]);
  useEffect(() => {
    if (loading || path.startsWith("/blog") || path === "/socials") return undefined;
    let cancelled = false, cleanup = () => {};
    const setup = async () => { try {
      const [{ default: Lenis }, { default: gsap }, { ScrollTrigger }] = await Promise.all([import("lenis"), import("gsap"), import("gsap/ScrollTrigger")]);
      if (cancelled) return; gsap.registerPlugin(ScrollTrigger);
      const lenis = new Lenis({ duration:1.15, smoothWheel:true, syncTouch:true, wheelMultiplier:0.9, touchMultiplier:1.1 });
      const onScroll = () => ScrollTrigger.update(); lenis.on("scroll", onScroll); const raf = time => lenis.raf(time*1000); gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
      const ctx = gsap.context(() => { gsap.utils.toArray(".gsap-section").forEach(section => gsap.fromTo(section,{y:35,opacity:0},{y:0,opacity:1,duration:.7,ease:"power3.out",scrollTrigger:{trigger:section,start:"top 88%",toggleActions:"play none none reverse"}})); gsap.utils.toArray(".experience-card,.education-card").forEach((card,index)=>gsap.fromTo(card,{opacity:0,x:index%2===0?-45:45},{opacity:1,x:0,duration:.7,delay:index*.08,ease:"power3.out",scrollTrigger:{trigger:card,start:"top 86%",toggleActions:"play none none reverse"}})); gsap.fromTo(".gsap-navbar",{y:-20,opacity:0},{y:0,opacity:1,duration:.6,ease:"power3.out"}); });
      ScrollTrigger.refresh(); cleanup=()=>{ctx.revert();lenis.off("scroll",onScroll);gsap.ticker.remove(raf);lenis.destroy();};
    } catch(error) { console.warn("Optional animation layer failed:",error); } };
    setup(); return ()=>{cancelled=true;cleanup();};
  }, [loading,path]);
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-[#0a0a0f] px-6"><div className="w-full max-w-md text-center"><div className="portfolio-spinner mx-auto mb-4" role="status" aria-label="Loading portfolio"/><p className="font-bold text-white">Loading latest portfolio content...</p><p className="mt-2 text-sm text-gray-400">Fetching the current data from the database.</p></div></div>;
  if (dataError) return <div className="flex min-h-screen items-center justify-center bg-[#0a0a0f] px-6 text-white"><div className="max-w-lg rounded-2xl border border-orange-500/20 bg-white/5 p-6 text-center"><h1 className="text-xl font-bold">Unable to load portfolio</h1><p className="mt-2 break-words text-sm text-gray-400">{dataError}</p><button type="button" onClick={refresh} className="mt-5 rounded-xl bg-orange-500 px-5 py-3 font-semibold text-black">Try again</button></div></div>;
  if (path === "/socials") return <><Navbar/><SocialsPage/></>;
  if (path === "/blog" || path.startsWith("/blog/")) return <><Navbar/><BlogPage slug={path.startsWith("/blog/") ? decodeURIComponent(path.slice(6)) : null}/></>;
  return <div className="min-h-screen overflow-x-hidden bg-[#0a0a0f]"><Navbar/><Hero/><About/><Skills/><Education/><Experience/><Projects/><FeaturedPosts/><Certificates/><Contact/><Footer/><ResumeModal isOpen={resumeOpen} onClose={()=>setResumeOpen(false)}/></div>;
}
export default function App() {
  const isAdmin = window.location.pathname.startsWith("/admin");
  return isAdmin ? <AdminApp/> : <SiteDataProvider><PublicErrorBoundary><PortfolioApp/></PublicErrorBoundary></SiteDataProvider>;
}
