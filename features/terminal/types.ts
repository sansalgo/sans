/**
 * Serializable snapshot of the portfolio data, passed from the server page to
 * the client terminal. React elements (icons) are stripped out because they
 * can't cross the server/client boundary as props.
 */
export type TerminalData = {
  user: {
    displayName: string
    firstName: string
    username: string
    pronouns: string
    jobTitle: string
    bio: string
    about: string
    address: string
    timeZone: string
    website: string
    emailB64: string
    jobs: { title: string; company: string; website: string }[]
  }
  socials: { name: string; title: string; handle: string; href: string }[]
  experiences: {
    id: string
    companyName: string
    companyWebsite?: string
    isCurrentEmployer?: boolean
    positions: {
      id: string
      title: string
      start: string
      end?: string
      employmentType?: string
      description?: string
      skills?: string[]
    }[]
  }[]
  projects: {
    id: string
    title: string
    start: string
    end?: string
    link: string
    skills: string[]
    description?: string
  }[]
  education: {
    id: string
    school: string
    degree?: string
    fieldOfStudy?: string
    start: string
    end?: string
    description?: string
    skills?: string[]
  }[]
  stack: { key: string; title: string; href: string; categories: string[] }[]
  certifications: {
    title: string
    issuer: string
    issueDate: string
    credentialURL: string
  }[]
  bookmarks: { title: string; url: string; author?: string; category: string }[]
  blog: DocEntry[]
  components: DocEntry[]
}

export type DocEntry = {
  slug: string
  title: string
  description: string
  createdAt: string
}
