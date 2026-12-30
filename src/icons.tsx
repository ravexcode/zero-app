import React from 'react';
import {Feather} from '@expo/vector-icons';
import {c} from './ui';

export type IconName =
  | 'dashboard' | 'projects' | 'todo' | 'ai' | 'overview' | 'members' | 'tickets'
  | 'erd' | 'kanban' | 'calendar' | 'flowchart' | 'github' | 'settings' | 'plus'
  | 'panel' | 'user' | 'logout' | 'billing' | 'eye' | 'eye-off' | 'issues';

const map: Record<IconName, React.ComponentProps<typeof Feather>['name']> = {
  dashboard:'layout',
  projects:'box',
  todo:'check-square',
  ai:'mouse-pointer',
  overview:'monitor',
  members:'users',
  tickets:'folder',
  erd:'database',
  kanban:'columns',
  calendar:'calendar',
  flowchart:'git-branch',
  github:'github',
  settings:'settings',
  plus:'plus',
  panel:'sidebar',
  user:'user',
  logout:'log-out',
  billing:'credit-card',
  eye:'eye',
  'eye-off':'eye-off',
  issues:'disc',
};

export function Icon({name,color=c.faint,size=16}:{name:IconName;color?:string;size?:number}){
  return <Feather name={map[name]} size={size} color={color} accessibilityElementsHidden importantForAccessibility="no"/>;
}
