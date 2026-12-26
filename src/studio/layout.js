export const stations = [
  { id: "projects", title: "Projects", icon: "layers", pin: [-5.4, 2.85, 0.35], stop: [-3.1, 0.35], yaw: -Math.PI / 2 },
  { id: "designs", title: "Design work", icon: "image", pin: [1.2, 3.9, -4.9], stop: [1.2, -3.05], yaw: Math.PI },
  { id: "experience", title: "Experience", icon: "briefcase", pin: [-4.55, 3.65, -4.65], stop: [-3.6, -2.8], yaw: -2.65 },
  { id: "profile", title: "Profile", icon: "user", pin: [-3.55, 1.7, 4.2], stop: [-2.9, 2.15], yaw: -0.55 },
  { id: "playground", title: "Playground", icon: "play", pin: [4.95, 2.95, -4.1], stop: [4.5, -2.1], yaw: 2.9 },
  { id: "contact", title: "Contact", icon: "mail", pin: [5.1, 2.25, 1.95], stop: [3.6, 1.75], yaw: 1.45 },
];

export const sections = [
  ...stations,
  { id: "stack", title: "Tech stack", icon: "code" },
  { id: "impact", title: "Engineering", icon: "file" },
];

export const start = [0.6, 0.85];
export const bounds = [-5.85, -4.88, 5.85, 4.85];
export const furniture = [
  [-6, -5, -2.85, -3.65],
  [-6, -2.65, -4.18, 2.55],
  [-4.5, -0.79, -3.38, 0.97],
  [-6, 2.45, -1.82, 5],
  [-0.55, -5, 3.55, -3.65],
  [3.65, -5, 6, -2.58],
  [4.1, 0.4, 6, 3.65],
  [1.32, 3.5, 3.41, 5],
];
