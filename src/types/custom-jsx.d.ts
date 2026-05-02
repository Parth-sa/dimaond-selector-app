 import type { DetailedHTMLProps, HTMLAttributes } from "react";

     declare global {
       namespace JSX {
         interface IntrinsicElements {
           "s-page": DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement>;
         }
       }
     }