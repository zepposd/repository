import React from 'react';
import { CategoryHierarchy, CategoryNode } from '../types';

interface MindMapViewProps {
    hierarchy: CategoryHierarchy;
    onSelectCategory: (path: string[]) => void;
}

const Tree: React.FC<{
    node: CategoryNode;
    path: string[];
    onSelectCategory: (path: string[]) => void;
}> = ({ node, path, onSelectCategory }) => {
    return (
        <ul>
            {Object.keys(node).sort().map(key => {
                const currentPath = [...path, key];
                return (
                    <li key={key}>
                        <div className="cursor-pointer hover:bg-indigo-600" onClick={() => onSelectCategory(currentPath)}>
                           {key}
                        </div>
                        {node[key] && <Tree node={node[key]!} path={currentPath} onSelectCategory={onSelectCategory} />}
                    </li>
                );
            })}
        </ul>
    );
};

export const MindMapView: React.FC<MindMapViewProps> = ({ hierarchy, onSelectCategory }) => {
    return (
        <div className="bg-gray-800 rounded-2xl p-6 shadow-lg text-center">
            <h2 className="text-2xl font-bold text-indigo-400 mb-8">Χάρτης Κατηγοριών</h2>
            <div className="mindmap-tree overflow-x-auto pb-4">
                 <ul>
                    {Object.keys(hierarchy).sort().map(key => {
                         const currentPath = [key];
                         return (
                            <li key={key}>
                                 <div className="cursor-pointer hover:bg-indigo-600" onClick={() => onSelectCategory(currentPath)}>
                                    {key}
                                 </div>
                                 {hierarchy[key] && <Tree node={hierarchy[key]!} path={currentPath} onSelectCategory={onSelectCategory} />}
                            </li>
                         )
                    })}
                 </ul>
            </div>
        </div>
    );
};