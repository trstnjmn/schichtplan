// settings.tsx
'use client';

import React from "react";
import TeamsList from "@/app/settings/TeamsList";
import AppSettings from "@/app/settings/AppSettings";



export default function Settings() {

    return (
        <div className='p-4 bg-base-200'>
            <AppSettings/>
            <TeamsList/>
        </div>
    );
}