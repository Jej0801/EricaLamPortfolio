// Site-wide facts. Edit here; layout code reads from this file.
export const site = {
    name: 'Erica Lam',
    // One-line identity shown under the name on every page.
    identity: 'Mechanical engineering student at UCLA. Medical devices, product design, and sustainability.',
    description: 'Mechanical engineering portfolio of Erica Lam, UCLA: medical device test fixtures, FEA, CNC machining, and product design.',
    email: 'ericalam06@g.ucla.edu',
    linkedin: 'https://www.linkedin.com/in/ericalam06',
    linkedinLabel: 'linkedin.com/in/ericalam06',
    location: 'Los Angeles, CA',
    // Drop the latest PDF at public/resume.pdf; every "resume" link points here.
    resume: 'resume.pdf',
};

// Grouped skills for the homepage. No skill bars, just what you can do.
export const skills: { group: string; items: string[] }[] = [
    { group: 'CAD & Design', items: ['SolidWorks', 'Onshape', 'AutoCAD', '3D Models & 2D Drawings', 'GD&T', 'Mechanism Design', 'DFM'] },
    { group: 'Analysis', items: ['FEA', 'Stress Analysis', 'Weight Analysis', 'Statistical Analysis', 'DOE'] },
    { group: 'Manufacturing', items: ['CNC Milling', 'SolidCAM', 'Manual Lathe & Mill', 'FDM/Resin 3D Printing', 'PrusaSlicer', 'Laser Cutting', 'Composite Layup'] },
    { group: 'Electronics', items: ['KiCAD PCB Design', 'SMD Soldering', 'Circuit Assembly', 'Arduino', 'ESP32', 'Raspberry Pi'] },
    { group: 'Programming', items: ['Python', 'C++', 'MATLAB', 'R', 'Java'] },
    { group: 'Lab & Test', items: ['Test Fixture Design', 'Test Protocols', 'Verification Reports', 'Rapid Prototyping'] },
];

// Prefix internal paths with the configured base (needed for GitHub Pages project sites).
export function url(path = '') {
    const base = import.meta.env.BASE_URL.replace(/\/$/, '');
    return `${base}/${path.replace(/^\//, '')}`;
}
