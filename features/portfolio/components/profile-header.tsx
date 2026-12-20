import { USER } from "@/features/portfolio/data/user"

import { SpotMark } from "@/components/spot-mark"

import { FlipSentences } from "./flip-sentences"
import {
  ResponsiveName,
  ResponsiveNameInlineScript,
} from "./responsive-name"
import { VerifiedIcon } from "./verified-icon"

const NAME_ID = "profile-name"

const NAME_VARIANTS = [
  USER.displayName,
  `${USER.firstName} ${USER.lastName.charAt(0)}`,
  USER.firstName,
  "Santhosh",
]

export function ProfileHeader() {
  return (
    <div className="screen-line-bottom grid grid-cols-[auto_1fr] grid-rows-[1fr_auto] overflow-y-clip border-x border-line">
      <figure className="relative col-span-2 p-2 sm:p-4">
        <SpotMark />
      </figure>

      <div className="flex flex-col">
        <div className="screen-line-top mt-auto shrink-0 border-r border-line">
          <div className="mx-0.5 my-0.75 flex">
            <div className="relative size-30 rounded-full min-[24rem]:size-32 sm:size-40">
              <img
                className="block size-full rounded-[inherit] object-cover select-none dark:hidden"
                src={USER.avatarVariants.light}
                alt="Avatar"
                fetchPriority="high"
              />
              <img
                className="hidden size-full rounded-[inherit] object-cover select-none dark:block"
                src={USER.avatarVariants.dark}
                alt="Avatar"
                fetchPriority="high"
              />
              <div
                className="pointer-events-none absolute inset-0 rounded-[inherit] inset-ring-1 inset-ring-line"
                aria-hidden
              />
            </div>
          </div>
        </div>
      </div>

      <div className="flex min-w-0 flex-col">
        <div className="z-1 mt-auto border-t border-line">
          <div className="flex items-center gap-2 pl-4">
            <ResponsiveName
              id={NAME_ID}
              variants={NAME_VARIANTS}
              className="relative min-w-0 -translate-y-px text-[2rem]/none font-medium tracking-tight"
            />

            <VerifiedIcon className="size-4.5 select-none" aria-hidden />

            {/* Must render after every sibling above so the pre-hydration
                measurement sees the full row's width (see responsive-name.tsx). */}
            <ResponsiveNameInlineScript id={NAME_ID} variants={NAME_VARIANTS} />
          </div>

          <FlipSentences className="h-12.5 border-t border-line py-1 pl-4 sm:h-9">
            {USER.flipSentences}
          </FlipSentences>
        </div>
      </div>
    </div>
  )
}
