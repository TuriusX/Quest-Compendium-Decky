import React from 'react';
import {questScene} from '../questBrief';

// Original miniature vignettes. Pure decoration, never a screenshot, landmark or item likeness.
// The sky and terrain stay still and require no image requests, animations or filters.
export const QuestScene = React.memo(function QuestScene({scene}:{scene:ReturnType<typeof questScene>}) {
  const gold='#ffe5a3', ink='#1d192f';
  return <svg className="qf-scene" aria-hidden="true" viewBox="0 0 180 84" preserveAspectRatio="xMaxYMax meet" fill={ink}>
    <g fill={gold}>
      <path d="M68 8l1.4 4.4L74 14l-4.6 1.4L68 20l-1.4-4.6L62 14l4.6-1.6zM161 17l.9 3.1 3.1.9-3.1.9L161 25l-.9-3.1L157 21l3.1-.9z"/>
      <path d="M90 9h1.5v1.5H90zM84 27h2v2h-2zM103 20h1.6v1.6H103zM49 29h1.5v1.5H49zM166 7h1v1h-1zM151 11h1v1h-1zM131 5h1v1h-1zM28 8h2v2h-2z"/>
      <circle cx="126" cy="32" r="22" opacity=".13"/><circle cx="126" cy="32" r="18" opacity=".2"/>
      <circle cx="126" cy="32" r="14.5"/>
    </g>
    <path d="M36 48l32-14 15 7 21-3 35 2 33-10 9 1v3l-24 9-42 8-42-7z" fill="#ffceab" opacity=".41"/>
    <path d="M0 56l19-6 6 2 24-11 14 8 21-13 7 6 11-2 15 10 8-5 11 6 23-15 8 2 13-9v55H0z" fill="#67537b"/>
    <path d="M52 56l32-20-4 8-6 1-2 4zM143 48l16-12-8 10z" fill="#f7bda1" opacity=".55"/>
    <path d="M0 61l23-8 26 11 23-10 5 2 13-4 4 2 21-9 21 11 44-14v42H0z" fill="#40365c"/>
    <path d="M0 79l23-10 39 1 25-7 31 4 40-7 22-12v36H0z" fill="#2c2344"/>
    <path d="M42 84q5-7 43-10t23-8l15-1q11 8-14 10t-29 9" fill="#ffc78d" opacity=".56"/>
    <path d="M73 71l6-11h-3l5-9h-2l5-13 4 13h-2l5 9h-3l6 10zM60 71l6-8h-3l5-8h-2l4-9 4 9h-2l4 8h-3l4 8zM142 72l7-15h-3l6-11h-3l6-13 5 13h-2l6 11h-3l7 15z"/>
    {scene==='trade'?<g>
      <path d="M99 40l42-3v34H99z"/>
      <path fill="#99614a" d="M103 41h34v18h-34z"/>
      <path fill={gold} d="M104 46h3v12h-3zM119 47h3v4h-3zM133 46h2v9h-2z"/>
      <path d="M93 41l10-16 30-2 14 18v4q-4 6-9 0-4 6-9 0-4 6-9 0-4 6-9 0-4 6-9 0-4 6-9 0z"/>
      <path d="M93 41l10-16 30-2 14 18z" fill="#a7444c"/>
      <path d="M94 41l9-16 5-.3-6 16.3v3q-4 5-8 0zM111 41l2-16.7 5-.3 2 17v3q-4 5-9 0zM129 41l-6-17 5-.4 10 17.4v3q-5 5-9 0z" fill="#f6c178"/>
      <path d="M99 60h41v12H99z" fill="#60384a"/>
      <path d="M97 59h46M103 63h31M112 25l21-2" fill="none" stroke="#fad080" strokeWidth="2"/>
      <path d="M106 58q0-8 6-6l-1-3h4l-1 3q5 0 5 6zm14 0q0-4 5-5v-4h3v4q4 2 4 5z"/>
      <path d="M96 46v7m-3 3 3-4 3 4v6h-6z" stroke="#482331" fill="#ffcd68"/>
      <path d="M116 26V11l13 2-4 3 5 2-14 1z" stroke={ink} strokeWidth="1.4" fill="#cf6352"/>
    </g>:scene==='battle'?<g stroke={ink} strokeLinejoin="round">
      {[1,-1].map(k=><g key={k} transform={'translate(122 49) rotate('+k*40+')'}>
        <path d="M-4 6v-34l4-10 4 10V6z" fill="#ffdea2" strokeWidth="2"/>
        <path d="M0-35V6h4v-34z" fill="#a25857"/>
        <path d="M-11 6l3 4h6v13h4V10h6l3-4z" strokeWidth="2"/>
        <circle cy="24" r="3.3" fill="#fcc378"/>
      </g>)}
    </g>:scene==='choice'?<g stroke={ink} strokeWidth="2" strokeLinejoin="round">
      <path d="M116 72l2-54 5-2 1 57z"/>
      <path d="M99 28l32-2 1 10-33 1-7-4zM107 41l31 3 7 6-8 4-31-3z" fill="#ad6d4b"/>
      <path d="M100 29l30-2M108 42l29 3" stroke={gold}/>
    </g>:scene==='camp'?<g>
      <path d="M89 69l19-37 19 37zM110 32l18 37 17-3-20-31z" fill="#eea167" stroke={ink} strokeWidth="2"/>
      <path d="M99 69l9-27 10 27z"/>
      <path d="M134 72q-8-2-2-13l3 5q3-9 0-13 10 9 7 18z" fill={gold}/>
    </g>:<g>
      <path d="M101 70V42l-3-2v-6h4v3h3v-4h4v4h4v-4h4v8l-2 1v3h14V28l-3-1v-4h5v3h3v-4h5v4h3v-4h4v6l-3 2v40h-14V58q-6-12-13 0v12z"/>
      <path d="M106 47v5h3v-5zm28-11v6h3v-6zm0 14v4h3v-4zM135 21V8l11 3-3 2 4 2-11 1v5z" fill={gold}/>
      <path d="M114 66v-8q8-16 17 0v8" stroke="#d58967" fill="none" strokeWidth="1.5"/>
    </g>}
    <path d="M88 84l22-9 19-5 12-1 13-4 8-2-8-2 8-10h-4l7-11h-4l9-18 6 17h-3l7 8v37zM0 84V69l34 4 8 5 22-1-28 7z"/>
    <path d="M80 74l4-6 1 5 6-2-4 5zm65 2 6-9 1 6 6-3-4 6z"/>
  </svg>;
});
