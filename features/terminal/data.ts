import "server-only"

import { getBlogPosts, getComponentDocs } from "@/features/doc/data/documents"
import type { Doc } from "@/features/doc/types/document"
import { BOOKMARKS } from "@/features/portfolio/data/bookmarks"
import { CERTIFICATIONS } from "@/features/portfolio/data/certifications"
import { EDUCATION } from "@/features/portfolio/data/education"
import { EXPERIENCES } from "@/features/portfolio/data/experiences"
import { PROJECTS } from "@/features/portfolio/data/projects"
import { SOCIAL_LINKS } from "@/features/portfolio/data/social-links"
import { TECH_STACK } from "@/features/portfolio/data/tech-stack"
import { USER } from "@/features/portfolio/data/user"

import type { DocEntry, TerminalData } from "./types"

function toDocEntry(doc: Doc): DocEntry {
  return {
    slug: doc.slug,
    title: doc.metadata.title,
    description: doc.metadata.description,
    createdAt: doc.metadata.createdAt,
  }
}

/** Collects every portfolio section into plain data the terminal can render. */
export function getTerminalData(): TerminalData {
  return {
    user: {
      displayName: USER.displayName,
      firstName: USER.firstName,
      username: USER.username,
      pronouns: USER.pronouns,
      jobTitle: USER.jobTitle,
      bio: USER.bio,
      about: USER.about,
      address: USER.address,
      timeZone: USER.timeZone,
      website: USER.website,
      emailB64: USER.emailB64,
      jobs: USER.jobs.map(({ title, company, website }) => ({
        title,
        company,
        website,
      })),
    },
    socials: SOCIAL_LINKS.map(({ name, title, handle, href }) => ({
      name,
      title,
      handle,
      href,
    })),
    experiences: EXPERIENCES.map((experience) => ({
      id: experience.id,
      companyName: experience.companyName,
      companyWebsite: experience.companyWebsite,
      isCurrentEmployer: experience.isCurrentEmployer,
      positions: experience.positions.map((position) => ({
        id: position.id,
        title: position.title,
        start: position.employmentPeriod.start,
        end: position.employmentPeriod.end,
        employmentType: position.employmentType,
        description: position.description,
        skills: position.skills,
      })),
    })),
    projects: PROJECTS.map((project) => ({
      id: project.id,
      title: project.title,
      start: project.period.start,
      end: project.period.end,
      link: project.link,
      skills: project.skills,
      description: project.description,
    })),
    education: EDUCATION.map((item) => ({
      id: item.id,
      school: item.school,
      degree: item.degree,
      fieldOfStudy: item.fieldOfStudy,
      start: item.period.start,
      end: item.period.end,
      description: item.description,
      skills: item.skills,
    })),
    stack: TECH_STACK.map(({ key, title, href, categories }) => ({
      key,
      title,
      href,
      categories,
    })),
    certifications: CERTIFICATIONS.map(
      ({ title, issuer, issueDate, credentialURL }) => ({
        title,
        issuer,
        issueDate,
        credentialURL,
      })
    ),
    bookmarks: BOOKMARKS.map(({ title, url, author, category }) => ({
      title,
      url,
      author,
      category,
    })),
    blog: getBlogPosts().map(toDocEntry),
    components: getComponentDocs().map(toDocEntry),
  }
}
