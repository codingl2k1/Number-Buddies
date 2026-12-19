const pen = 'stroke="#2b2d42" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"';

const digits = [
  {
    colour: "#f8f9fa",
    path: "M60 35C36 35 30 54 30 77s8 42 30 42 30-18 30-42S84 35 60 35Z",
    shine: "M49 36q-9 4-13 12",
    face: [60, 111],
    accessory: `<path d="M34 32q-6-12 6-16 1-11 13-10 9 0 12 10 13-2 15 9 1 8-9 10Z" fill="#fff" ${pen}/><path d="M49 60q-7 21 0 37m22-37q7 21 0 37" fill="none" stroke="#9fd1e8" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 5"/>`,
  },
  {
    colour: "#ff595e",
    path: "M40 51 62 35v83M42 118h42",
    shine: "M43 46l10-7",
    face: [62, 64],
    accessory: `<path d="m46 34-5-18 12 5 8-13 9 13 13-4-5 18z" fill="#ffdb57" ${pen}/><path d="M62 85v18" fill="none" stroke="#ffb6ab" stroke-width="4" stroke-linecap="round"/><circle cx="62" cy="25" r="3" fill="#fff6c6"/>`,
  },
  {
    colour: "#ff924c",
    path: "M35 54c5-29 55-28 54 2-1 15-29 32-53 62h55",
    shine: "M39 47q4-7 12-9",
    face: [61, 115],
    accessory: `<path d="M75 75q-16-13-15-2l1 9q0 8 14 0 14 11 15 2l1-10q1-10-16 1Z" fill="#42d7c1" ${pen}/><circle cx="76" cy="79" r="3.6" fill="#64e5d4" ${pen}/><circle cx="36" cy="110" r="3" fill="#ffb981"/><circle cx="89" cy="123" r="3.5" fill="#ffb981"/>`,
  },
  {
    colour: "#ffca3a",
    path: "M37 42c20-15 50-8 50 12 0 14-12 22-27 22 18 0 31 5 31 20 0 23-33 30-55 14",
    shine: "M39 39q5-4 11-4",
    face: [67, 104],
    accessory: `<path d="M42 34q-6-12-1-20 3-3 17 11m10-1q11-14 15-11 6 6-1 20" fill="#ffca3a" ${pen}/><path d="m44 20 8 7-9 3Zm36 1-7 7 8 2Z" fill="#f99190"/><path d="M47 109h.1m3 3h.1m-5 0h.1m41-3h.1m-3 3h.1m5 0h.1" stroke="#a95f39" stroke-width="1.8" stroke-linecap="round"/>`,
  },
  {
    colour: "#8ac926",
    path: "M73 35 32 88h60M77 59v59",
    shine: "M62 47l7-10",
    face: [76, 84],
    accessory: `<path d="M75 29q-18-1-23-17 16-3 23 11 2-21 20-18 1 16-20 24" fill="#72c378" ${pen}/><path d="M76 21v14" stroke="#2b2d42" stroke-width="2.5" stroke-linecap="round"/><path d="M44 77h5v5h-5zm5 5h5v5h-5zm29 21h5v5h-5zm-5 5h5v5h-5z" fill="#c0ec77"/>`,
  },
  {
    colour: "#1982c4",
    path: "M87 36H41l-7 40c25-14 57-6 57 17 0 23-26 32-54 18",
    shine: "M49 36h12",
    face: [67, 110],
    accessory: `<path d="m45 61 3.8 7.8 8.6 1.2-6.2 6.1 1.5 8.6-7.7-4.1-7.7 4.1 1.5-8.6-6.2-6.1 8.6-1.2Z" fill="#ffdd63" ${pen}/><path d="M42 38h18" stroke="#91d1ed" stroke-width="3" stroke-linecap="round"/>`,
  },
  {
    colour: "#7b2cbf",
    path: "M82 37c-33-4-52 21-52 54 0 18 12 29 30 29 19 0 30-10 30-27 0-25-37-34-55-10",
    shine: "M49 48q5-5 12-6",
    face: [62, 109],
    accessory: `<path d="M56 35 82 8l6 22 11 5q6 7-5 10l-35 2q-15-4-3-12Z" fill="#59468d" ${pen}/><path d="m61 31 31 2-4 5-28-1Z" fill="#f6c458"/><path d="m39 88 2 5 5 1-5 2-2 5-2-5-5-2 5-1Zm39-7 2 4 5 2-5 1-2 5-2-5-4-1 4-2Z" fill="#f2caff"/>`,
  },
  {
    colour: "#ff6b9d",
    path: "M32 36h56l-37 83",
    shine: "M37 35h12",
    face: [58, 99],
    accessory: `<path d="M51 30h25" stroke="#ffd476" stroke-width="3.4" stroke-linecap="round"/><path d="M51 35h25" stroke="#8beacb" stroke-width="3.4" stroke-linecap="round"/><path d="M51 40h25" stroke="#9fcfff" stroke-width="3.4" stroke-linecap="round"/><path d="m94 20-15 18 8 1-5 13 18-19-9-2Z" fill="#ffe26b" ${pen}/>`,
  },
  {
    colour: "#00bbf9",
    path: "M60 33c-18 0-28 8-28 21 0 15 18 21 28 25 16 5 31 11 31 24 0 13-13 20-31 20s-31-7-31-20c0-14 17-20 31-24 13-4 28-10 28-25 0-13-10-21-28-21Z",
    shine: "M43 37q6-4 14-4",
    face: [60, 113],
    accessory: `<path d="M39 75q19 6 43-1l4 11q-17 8-44 1Z" fill="#ff776c" ${pen}/><path d="M82 77q16-5 25 4l-11 2 7 8q-16 1-21-10" fill="#ff776c" ${pen}/>`,
  },
  {
    colour: "#ff7f50",
    path: "M39 117c32 4 51-20 51-54 0-17-11-29-30-29-18 0-30 11-30 26 0 25 36 35 56 11",
    shine: "M42 39q6-4 14-5",
    face: [61, 71],
    accessory: `<path d="M80 30c-13-5-10-18 1-15 0-11 13-13 15-2 9-6 17 4 10 11 7 9-4 17-12 10-4 11-16 9-14-4Z" fill="#fff2d5" ${pen}/><circle cx="91" cy="24" r="5" fill="#f6bd45"/><circle cx="35" cy="55" r="3.5" fill="#ffd5ac"/><circle cx="85" cy="55" r="3" fill="#ffd5ac"/><circle cx="79" cy="95" r="3.5" fill="#ffd5ac"/>`,
  },
];

function face(digit, decoration = "") {
  const [x, y] = digits[digit].face;
  return `<g transform="translate(${x} ${y})">
    <g fill="${digit === 0 ? "#8acdeb" : "#ffb3c6"}" opacity=".83"><ellipse cx="-14" cy="4" rx="4.6" ry="2.3"/><ellipse cx="14" cy="4" rx="4.6" ry="2.3"/></g>
    <g class="face-idle">
      <g class="eyes"><ellipse cx="-7.7" cy="-4.7" rx="5.1" ry="6.5" fill="white"/><ellipse cx="7.7" cy="-4.7" rx="5.1" ry="6.5" fill="white"/>
        <g fill="#2b2d42"><ellipse cx="-6.7" cy="-3.8" rx="2.7" ry="3.8"/><ellipse cx="8.5" cy="-3.8" rx="2.7" ry="3.8"/></g><g fill="#fff"><circle cx="-6" cy="-5.2" r="1"/><circle cx="9.2" cy="-5.2" r="1"/></g>
      </g><path d="M-4 4q4 6 8 0" fill="none" ${pen}/>
    </g>
    <g class="face-listen"><g fill="#fff"><ellipse cx="-8" cy="-5" rx="5.7" ry="7.3"/><ellipse cx="8" cy="-5" rx="5.7" ry="7.3"/></g>
      <g fill="#2b2d42"><ellipse cx="-6" cy="-4" rx="2.9" ry="3.8"/><ellipse cx="10" cy="-4" rx="2.9" ry="3.8"/><ellipse cy="5.6" rx="3.2" ry="3.8"/></g>
      <g fill="white"><circle cx="-5.4" cy="-5.5" r=".9"/><circle cx="10.7" cy="-5.5" r=".9"/></g>
    </g>
    <g class="face-happy"><path d="M-12-3q4-6 8 0m8 0q4-6 8 0" fill="none" ${pen}/><path d="M-6 3h12q-1 9-6 9t-6-9Z" fill="#2b2d42"/><path d="M-3 9q3-3 6 0-3 3-6 0Z" fill="#ff91a1"/></g>
    ${decoration}
  </g>`;
}

export function buddy(digit, extraClass = "", outfit) {
  const {path, colour, shine, accessory} = digits[digit];
  return `<svg class="buddy ${extraClass}" viewBox="0 0 120 154" aria-hidden="true">
    <ellipse class="buddy-shadow" cx="60" cy="145" rx="37" ry="5" fill="#2b2d42" opacity=".15"/>
    <g class="buddy-art">
      <g fill="none" stroke="#2b2d42" stroke-width="3.4" stroke-linecap="round">
        <path class="hand" d="M26 87q-13-1-16-13m0 0-4-5m4 5 1-7M90 87q12 1 18-10m0 0 4-4m-4 4 1-6"/>
        <path d="M45 123q-4 17-12 17m42-17q4 17 12 17"/>
      </g>
      <g fill="none" stroke-linecap="round" stroke-linejoin="round">
        <path d="${path}" stroke="#2b2d42" stroke-width="36"/>
        <path d="${path}" stroke="${colour}" stroke-width="29"/>
        <path d="${shine}" stroke="white" stroke-width="4.5" opacity=".58"/>
      </g>
      ${outfit?.art ?? accessory}
      ${face(digit, outfit?.face)}
    </g>
  </svg>`;
}

export function tokens(number) {
  if (!number) {
    return '<svg class="zero-token" viewBox="0 0 48 31"><path d="M11 25c-11 0-11-10-4-12 0-8 11-10 15-5 6-6 14-3 15 3 10-1 12 14 2 14Z" fill="#fcfdf2" stroke="#74938b" stroke-width="2" stroke-dasharray="3 3"/></svg>';
  }
  return Array.from({length: number}, (_, index) => {
    const colour = number >= 10
      ? (index < 10 ? digits[1].colour : digits[number % 10].colour)
      : digits[number].colour;
    return `<svg class="token" viewBox="0 0 23 22" style="--token:${colour}"><g class="token-body"><rect class="tile" x="1" y="1" width="21" height="20" rx="6" stroke="#28352b" stroke-opacity=".53"/>
     ${index % 3 === 0 ? '<path d="m11.5 5.5 1.5 3 3.2.4-2.3 2.3.5 3.2-2.9-1.5-2.9 1.5.6-3.2-2.4-2.3 3.2-.4Z" fill="#fff8dc"/>' : '<path d="M8.5 9v.1m6 0V9m-5.7 3q2.7 3 5.4 0" stroke="#2b2d42" stroke-width="1.2" stroke-linecap="round" fill="none"/>'}
    </g><path class="cross-mark" d="M5.5 5.5l12 11M17.5 5.5l-12 11" fill="none" stroke="#8b3a34" stroke-width="2.6" stroke-linecap="round"/></svg>`;
  }).join("");
}
