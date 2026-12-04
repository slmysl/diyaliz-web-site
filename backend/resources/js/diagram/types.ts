export type DiagramColor =
    | 'black'
    | 'navy'
    | 'navy-light'
    | 'blue'
    | 'blue-light'
    | 'brown'
    | 'orange'
    | 'orange-light'
    | 'green'
    | 'green-light'
    | 'maroon'
    | 'maroon-light'
    | 'purple'
    | 'purple-light';

export interface DiagramNode {
    id: string;
    label: string;
    color: DiagramColor;
    dashedLinkTo: string | null;
    children: DiagramNode[];
}

export type Orientation = 'horizontal' | 'vertical';

export interface DiagramData {
    slug: string;
    title: string;
    orientation: Orientation;
    root: DiagramNode;
}
