import { useMemo } from "react";
import { useSiteData } from "../lib/SiteDataContext";
import { FiArrowLeft, FiArrowUpRight, FiCalendar, FiClock, FiGithub, FiLinkedin, FiExternalLink } from "react-icons/fi";
import { FaGithub, FaLinkedin, FaTwitter, FaInstagram } from "react-icons/fa";

const icons = { github: FaGithub, linkedin: FaLinkedin, twitter: FaTwitter, instagram: FaInstagram };
function slugify(value = "") { return String(value).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
function Inline({ text }) {
  const parts = String(text).split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2,-2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i} className="rounded bg-white/10 px-1.5 py-0.5 text-orange-200">{part.slice(1,-1)}</code>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) { const safe = /^(https?:|mailto:)/i.test(link[2]); return safe ? <a key={i} href={link[2]} target="_blank" rel="noreferrer" className="text-orange-400 underline">{link[1]}</a> : <span key={i}>{link[1]}</span>; }
    return part;
  });
}
function Markdown({ source = "" }) {
  const blocks = useMemo(() => String(source).replace(/^---[\s\S]*?---\s*/, "").split(/\n\s*\n/), [source]);
  return <div className="blog-markdown space-y-5">{blocks.map((block, i) => {
    const lines = block.split("\n");
    if (block.startsWith("```")) return <pre key={i} className="overflow-x-auto rounded-xl border border-white/10 bg-black/40 p-4 text-sm text-slate-200"><code>{lines.slice(1, lines[lines.length-1]?.startsWith("```") ? -1 : undefined).join("\n")}</code></pre>;
    if (/^#{1,6} /.test(block)) { const level = block.match(/^#+/)[0].length; const Tag = `h${Math.min(level, 4)}`; return <Tag key={i} className="font-bold text-white">{Inline({text:block.replace(/^#{1,6} /,"")})}</Tag>; }
    if (lines.every(line => /^\s*[-*] /.test(line))) return <ul key={i} className="list-disc space-y-2 pl-6">{lines.map((line,j)=><li key={j}><Inline text={line.replace(/^\s*[-*] /,"")}/></li>)}</ul>;
    if (lines.every(line => /^\s*\d+\. /.test(line))) return <ol key={i} className="list-decimal space-y-2 pl-6">{lines.map((line,j)=><li key={j}><Inline text={line.replace(/^\s*\d+\. /,"")}/></li>)}</ol>;
    return <p key={i} className="leading-8 text-slate-300">{lines.map((line,j)=><span key={j}>{j>0 && <br/>}<Inline text={line}/></span>)}</p>;
  })}</div>;
}
export function SocialsPage() {
  const { socials = [] } = useSiteData();

  return (
    <main className="socials-page">
      <div className="socials-container">
        <a href="/" className="socials-back">
          <FiArrowLeft aria-hidden="true" />
          <span>Back to portfolio</span>
        </a>

        <header className="socials-header">
          <h1>
            Find me <span className="gradient-text">online</span>
          </h1>
          <p>Connect with me across platforms.</p>
        </header>

        {socials.length > 0 ? (
          <div className="socials-grid">
            {socials.map((social, index) => {
              const Icon = icons[String(social.icon || "").toLowerCase()] || FiExternalLink;
              return (
                <a
                  key={social.id || index}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="socials-card"
                  aria-label={`${social.name || "Social profile"} (opens in a new tab)`}
                >
                  <span className="socials-icon" aria-hidden="true">
                    <Icon />
                  </span>
                  <span className="socials-info">
                    <strong>{social.name || "Social profile"}</strong>
                    <span className="socials-url">{social.url}</span>
                  </span>
                  <FiArrowUpRight className="socials-arrow" aria-hidden="true" />
                </a>
              );
            })}
          </div>
        ) : (
          <p className="socials-empty">Social links will appear here soon.</p>
        )}
      </div>
    </main>
  );
}
export function BlogPage({ slug }) {
  const { blogPosts = [], featuredPosts = [] } = useSiteData();
  const posts = blogPosts.filter(p => p.published !== false);
  const post = slug ? posts.find(p => (p.slug || slugify(p.title)) === slug) : null;
  if (slug && !post) return <main className="min-h-screen bg-[#0a0a0f] px-6 pt-36 text-center text-white"><h1 className="text-3xl font-bold">Blog not found</h1><a className="mt-5 inline-block text-orange-400" href="/blog">Back to blog</a></main>;
  if (post) return <main className="min-h-screen bg-[#0a0a0f] px-6 pb-20 pt-32 text-white"><article className="mx-auto max-w-3xl"><a href="/blog" className="mb-8 inline-flex items-center gap-2 text-sm text-orange-400"><FiArrowLeft/> All articles</a>{post.coverImage && <img src={post.coverImage} alt="" className="mb-8 max-h-[420px] w-full rounded-3xl object-cover"/>}<div className="mb-4 flex flex-wrap gap-4 text-xs text-slate-500"><span><FiCalendar className="mr-1 inline"/>{post.publishedAt || post.createdAt || ""}</span><span><FiClock className="mr-1 inline"/>{Math.max(1,Math.ceil(String(post.markdownContent||"").split(/\s+/).length/200))} min read</span></div><h1 className="mb-6 text-4xl font-bold md:text-5xl">{post.title}</h1>{post.description && <p className="mb-10 text-lg text-slate-400">{post.description}</p>}<Markdown source={post.markdownContent || ""}/>{post.githubUrl && <a className="mt-10 inline-flex items-center gap-2 text-orange-400" href={post.githubUrl} target="_blank" rel="noreferrer"><FiGithub/> View Markdown source</a>}</article></main>;
  return <main className="min-h-screen bg-[#0a0a0f] px-6 pb-20 pt-32 text-white"><div className="mx-auto max-w-6xl"><a href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-orange-400"><FiArrowLeft/> Back to portfolio</a><h1 className="text-4xl font-bold md:text-5xl">Thoughts & <span className="gradient-text">articles</span></h1><p className="mt-4 text-slate-400">Notes, tutorials and things I learn while building.</p>{featuredPosts.filter(p=>p.isFeatured!==false).length>0 && <div className="mt-10 grid gap-5 md:grid-cols-2">{featuredPosts.filter(p=>p.isFeatured!==false).map((p,i)=><a key={p.id||i} href={p.externalUrl||p.url} target="_blank" rel="noreferrer" className="glass overflow-hidden rounded-2xl p-5"><span className="text-xs font-semibold uppercase tracking-widest text-orange-400">Featured · {p.platform||"Post"}</span><h2 className="mt-3 text-xl font-bold">{p.title}</h2><p className="mt-2 text-sm text-slate-400">{p.description}</p></a>)}</div>}<div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">{posts.map((p,i)=><a key={p.id||i} href={`/blog/${p.slug||slugify(p.title)}`} className="glass group overflow-hidden rounded-2xl transition hover:-translate-y-1">{p.coverImage && <img src={p.coverImage} alt="" className="h-48 w-full object-cover"/>}<div className="p-6"><p className="text-xs text-orange-400">{p.category||"Article"} {p.publishedAt ? `· ${p.publishedAt}` : ""}</p><h2 className="mt-3 text-xl font-bold group-hover:text-orange-400">{p.title}</h2><p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-400">{p.description}</p><span className="mt-5 inline-flex items-center gap-2 text-sm text-orange-400">Read article <FiArrowUpRight/></span></div></a>)}</div>{posts.length===0 && <p className="mt-12 rounded-2xl border border-dashed border-white/10 p-10 text-center text-slate-400">No articles published yet. Check back soon.</p>}</div></main>;
}
export function FeaturedPosts() {
  const { featuredPosts = [] } = useSiteData();
  const posts = featuredPosts.filter(p=>p.isFeatured!==false);
  if (!posts.length) return null;
  return <section id="featured" className="gsap-section px-6 py-20"><div className="container mx-auto"><div className="mb-10 text-center"><p className="text-sm font-semibold uppercase tracking-widest text-orange-400">What I share</p><h2 className="mt-3 text-4xl font-bold text-white">Featured <span className="gradient-text">Posts</span></h2><p className="mt-3 text-slate-400">A few posts and updates from around the web.</p></div><div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{posts.map((p,i)=>{const Icon=icons[String(p.platform||"").toLowerCase()]||FiExternalLink;return <a key={p.id||i} href={p.externalUrl||p.url||"#"} target="_blank" rel="noreferrer" className="glass overflow-hidden rounded-2xl transition hover:-translate-y-1">{p.imageUrl && <img src={p.imageUrl} alt="" className="h-48 w-full object-cover"/>}<div className="p-6"><span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-orange-400"><Icon/> {p.platform||"Featured"}</span><h3 className="mt-3 text-xl font-bold text-white">{p.title}</h3><p className="mt-3 text-sm leading-6 text-slate-400">{p.description}</p><span className="mt-5 inline-flex items-center gap-2 text-sm text-orange-400">View post <FiArrowUpRight/></span></div></a>})}</div><div className="mt-8 text-center"><a href="/socials" className="text-sm text-orange-400">More ways to connect <FiArrowUpRight className="inline"/></a></div></div></section>;
}
