import React, { useState, useRef, useEffect } from 'react';
import { CategoryHierarchy, CategoryNode } from '../types';
import { FilterIcon } from './Icons';

interface CategoryFilterProps {
  hierarchy: CategoryHierarchy;
  selectedFilters: string[][];
  onFilterChange: (newFilters: string[][]) => void;
}

const FilterNode: React.FC<{
    node: CategoryNode;
    path: string[];
    selectedFilters: string[][];
    onToggle: (path: string[]) => void;
}> = ({ node, path, selectedFilters, onToggle }) => {

    const isSelected = (currentPath: string[]) => {
        return selectedFilters.some(s => JSON.stringify(s) === JSON.stringify(currentPath));
    };
    
    return (
        <div className="pl-4">
            {Object.keys(node).sort().map(key => {
                const currentPath = [...path, key];
                const isChecked = isSelected(currentPath);

                return (
                    <div key={key}>
                        <div className="flex items-center my-1">
                            <input
                                type="checkbox"
                                id={`filter-${currentPath.join('-')}`}
                                checked={isChecked}
                                onChange={() => onToggle(currentPath)}
                                className="h-4 w-4 rounded border-gray-600 bg-gray-900 text-indigo-600 focus:ring-indigo-600"
                            />
                            <label htmlFor={`filter-${currentPath.join('-')}`} className="ml-2 text-gray-300 cursor-pointer">{key}</label>
                        </div>
                        {node[key] && <FilterNode node={node[key]!} path={currentPath} selectedFilters={selectedFilters} onToggle={onToggle} />}
                    </div>
                );
            })}
        </div>
    );
};

export const CategoryFilter: React.FC<CategoryFilterProps> = ({ hierarchy, selectedFilters, onFilterChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const wrapperRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, [wrapperRef]);
    
    const handleToggle = (path: string[]) => {
        const isAlreadySelected = selectedFilters.some(f => JSON.stringify(f) === JSON.stringify(path));
        let newFilters: string[][];
        if (isAlreadySelected) {
            newFilters = selectedFilters.filter(f => JSON.stringify(f) !== JSON.stringify(path));
        } else {
            newFilters = [...selectedFilters, path];
        }
        onFilterChange(newFilters);
    };

    return (
        <div className="relative" ref={wrapperRef}>
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center gap-2 bg-gray-800 border border-gray-700 rounded-lg py-2 px-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none w-full md:w-auto justify-center"
            >
                <FilterIcon className="w-5 h-5" />
                <span>Φίλτρο Κατηγοριών</span>
                {selectedFilters.length > 0 && (
                    <span className="bg-indigo-600 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                        {selectedFilters.length}
                    </span>
                )}
            </button>
            
            {isOpen && (
                <div className="absolute z-20 mt-2 w-80 bg-gray-800 border border-gray-700 rounded-lg shadow-xl right-0 p-4">
                    <div className="max-h-80 overflow-y-auto pr-2">
                        {Object.keys(hierarchy).sort().map(key => {
                            const path = [key];
                            const isChecked = selectedFilters.some(f => JSON.stringify(f) === JSON.stringify(path));

                            return (
                                <div key={key}>
                                    <div className="flex items-center my-1">
                                         <input
                                            type="checkbox"
                                            id={`filter-${path.join('-')}`}
                                            checked={isChecked}
                                            onChange={() => handleToggle(path)}
                                            className="h-4 w-4 rounded border-gray-600 bg-gray-900 text-indigo-600 focus:ring-indigo-600"
                                        />
                                        <label htmlFor={`filter-${path.join('-')}`} className="ml-2 text-gray-200 font-semibold cursor-pointer">{key}</label>
                                    </div>
                                    {hierarchy[key] && <FilterNode node={hierarchy[key]!} path={path} selectedFilters={selectedFilters} onToggle={handleToggle} />}
                                </div>
                            );
                        })}
                    </div>
                    {selectedFilters.length > 0 && (
                         <div className="mt-4 pt-4 border-t border-gray-700">
                             <button onClick={() => { onFilterChange([]); setIsOpen(false); }} className="w-full text-center text-sm text-indigo-400 hover:text-indigo-300">
                                 Καθαρισμός Φίλτρων
                             </button>
                         </div>
                    )}
                </div>
            )}
        </div>
    );
};