/** Static-only search inventory, created from actual published article routes. */
export function buildSearchEntries({ manifest, plan, locale, defaultLocale, readFrontmatter }) {
  const sections = new Map(
    plan.sections.filter(section=>section.status==="published")
      .map(section=>[section.slug,section]),
  )
  const slugs = new Set()
  return manifest.filter(entry=>entry.status==="published" && sections.has(entry.section))
    .map(entry=>{
      if(slugs.has(entry.slug))throw new Error("Duplicate published article slug: "+entry.slug)
      slugs.add(entry.slug)
      if(entry.url!=="/"+entry.section+"/"+entry.slug+"/"){
        throw new Error("Invalid search route for "+entry.slug)
      }
      const meta=readFrontmatter(entry.slug)
      const title=meta.title || entry.title
      const description=meta.description || entry.playerQuestion
      return {
        title, description, section:sections.get(entry.section).label,
        pageType:entry.pageType,
        url:locale===defaultLocale?entry.url:"/"+locale+entry.url,
        keywords:[entry.primaryKeyword,...entry.secondaryKeywords],
      }
    })
}
