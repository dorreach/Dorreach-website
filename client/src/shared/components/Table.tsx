import React from 'react';

interface TableProps {
  headers: React.ReactNode[];
  children: React.ReactNode;
  className?: string;
}

export const Table: React.FC<TableProps> = ({ headers, children, className = '' }) => {
  return (
    <div
      className={`bg-white rounded-2xl sm:rounded-3xl border border-[#123F27]/12 overflow-hidden shadow-2xs ${className}`}
    >
      <div className="overflow-x-auto no-scrollbar sm:scrollbar-auto">
        <table className="w-full text-left border-collapse min-w-[540px]">
          <thead>
            <tr className="bg-[#EAF3DF]/55 border-b border-[#123F27]/10">
              {headers.map((header, idx) => (
                <th
                  key={idx}
                  className="px-3 sm:px-4 py-2.5 sm:py-3 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#123F27] whitespace-nowrap"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#123F27]/8 text-xs sm:text-sm text-[#202820]">
            {children}
          </tbody>
        </table>
      </div>
    </div>
  );
};
