import React from 'react';
import { Briefcase } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-gray-200 mt-auto">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-blue-600 flex items-center justify-center text-white">
              <Briefcase className="w-4 h-4" />
            </div>
            <span className="text-lg font-bold text-gray-900">TaskHub</span>
            <span className="text-sm text-gray-500">© {new Date().getFullYear()} All rights reserved.</span>
          </div>

          <p className="text-xs text-gray-500 text-center">
            Built with Spring Boot, PostgreSQL, Spring Security, JWT, React, TypeScript & Tailwind CSS.
          </p>
        </div>
      </div>
    </footer>
  );
};
