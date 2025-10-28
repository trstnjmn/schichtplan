'use client'

import dynamic from 'next/dynamic'
import { ComponentProps } from 'react'

const TipTap = dynamic(() => import('./TitTap'), {
    ssr: false,
    loading: () => (
        <div className="border rounded-lg bg-base-100 min-h-[12rem] animate-pulse" />
    ),
})

type ClientTipTapProps = ComponentProps<typeof TipTap>

export default function ClientTipTap(props: ClientTipTapProps) {
    return <TipTap {...props} />
}