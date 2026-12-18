// The site map. One entry per HTML page. Each page shows only its own sections.
// "slug" is the folder the page is published in ('' is the site root).
// Help and About are written once (sections "help" and "about") and sit on one page in each view. That page has footer:true: it is linked from the footer, not from the top menu.
export const VIEWS = {
  community: {
    label: { en: 'Community', es: 'Comunidad' },
    description: { en: 'For residents, families and community groups', es: 'Para residentes, familias y grupos comunitarios' },
    pages: [
      { slug: '', key: 'lookup', label: { en: 'Your community', es: 'Su comunidad' }, title: 'Your community', sections: ['lookup'] },
      { slug: 'compare', key: 'compare', label: { en: 'Compare places', es: 'Comparar lugares' }, title: 'Compare places', sections: ['compare'] },
      { slug: 'get-help', key: 'get-help', label: { en: 'Get help and act', es: 'Ayuda y acción' }, title: 'Get help and take action', sections: ['assist', 'act', 'officials', 'community-guide'] },
      { slug: 'scams', key: 'scams', label: { en: 'Scams and bad loans', es: 'Estafas y préstamos' }, title: 'Scams and predatory loans', sections: ['scams'] },
      { slug: 'stories', key: 'stories', label: { en: 'Stories and what works', es: 'Historias y qué funciona' }, title: 'Stories and what works', sections: ['hope', 'works'] },
      { slug: 'about', key: 'about', label: { en: 'About and help', es: 'Acerca de y ayuda' }, footer: true, title: 'About, privacy and help', sections: ['help', 'about'] }
    ]
  },
  research: {
    label: { en: 'Research', es: 'Investigación' },
    description: { en: 'For researchers, educators, analysts and policy teams', es: 'Para investigadores, educadores, analistas y equipos de políticas' },
    pages: [
      { slug: 'research', key: 'lookup', label: { en: 'ZIP profile', es: 'Perfil por ZIP' }, title: 'ZIP profile', sections: ['lookup', 'placestory'] },
      { slug: 'research/compare', key: 'compare', label: { en: 'Compare and trends', es: 'Comparar y tendencias' }, title: 'Compare and trends', sections: ['compare', 'dashboards', 'trends'] },
      { slug: 'research/evidence', key: 'evidence', label: { en: 'Evidence', es: 'Evidencia' }, title: 'Evidence', sections: ['lenses', 'opportunity-atlas', 'works', 'accountability', 'money'] },
      { slug: 'research/history', key: 'history', label: { en: 'History', es: 'Historia' }, title: 'How we got here: a history of poverty', sections: ['history'] },
      { slug: 'research/data', key: 'data', label: { en: 'Data, methods and export', es: 'Datos, métodos y exportación' }, title: 'Data, methods and export', sections: ['export', 'data', 'layers', 'method'] },
      { slug: 'research/about', key: 'about', label: { en: 'About and help', es: 'Acerca de y ayuda' }, footer: true, title: 'About, privacy and help', sections: ['help', 'about'] }
    ]
  }
};

export const allPages = () => Object.entries(VIEWS).flatMap(([view, v]) => v.pages.map(p => ({ ...p, view })));
export const rootFor = slug => slug ? '../'.repeat(slug.split('/').length) : '';
export const pageUrl = (slug) => slug ? slug + '/' : '';
export const sectionIds = () => [...new Set(allPages().flatMap(p => p.sections))];
