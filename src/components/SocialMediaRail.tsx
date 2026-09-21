import React from 'react';
import { Facebook, Instagram, Linkedin, Youtube } from 'lucide-react';

const socialLinks = [
  { label: 'X (Twitter)', href: 'https://x.com/DorReach_Farms', icon: <span className="text-[22px] font-semibold leading-none">𝕏</span>, color: 'text-stone-900' },
  { label: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61587725965555', icon: <Facebook className="h-5 w-5 fill-current" />, color: 'text-blue-600' },
  { label: 'Instagram', href: 'https://www.instagram.com/dorreach_farms?stkn=MWF3bWs3MDFxdnBneQ%3D%3D&utm_source=qr', icon: <Instagram className="h-5 w-5" />, color: 'text-pink-600' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/dorreach?utm_source=share_via&utm_content=profile&utm_medium=member_ios', icon: <Linkedin className="h-5 w-5 fill-current" />, color: 'text-blue-700' },
  { label: 'YouTube', href: 'https://www.youtube.com/@dorReach', icon: <Youtube className="h-5 w-5 fill-current" />, color: 'text-red-600' },
];

export const SocialMediaRail: React.FC = () => (
  <aside className="fixed left-3 top-1/2 z-30 hidden -translate-y-1/2 flex-col gap-2 md:flex" aria-label="DorReach social media">
    {socialLinks.map(({ label, href, icon, color }) => (
      <a
        key={label}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Visit DorReach on ${label}`}
        title={label}
        className={`flex h-11 w-11 items-center justify-center rounded-full border border-slate-200 bg-white shadow-md transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-amber-400 ${color}`}
      >
        {icon}
      </a>
    ))}
  </aside>
);
