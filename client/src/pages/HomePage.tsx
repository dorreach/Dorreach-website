import React from 'react';
import { HomeHeroAndServices } from '../components/home/HomeHeroAndServices';
import { HomeLowerSections } from '../components/home/HomeLowerSections';

export const HomePage: React.FC = () => {
  return (
    <div className="bg-[#FAF8EF]">
      <HomeHeroAndServices />
      <HomeLowerSections />
    </div>
  );
};
