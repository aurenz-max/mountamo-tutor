import { transform } from 'sucrase';

/** The text of `things/placeArt.js`: the art kit compiled, as a module. Also used by its test. */
export const placeArtModule = (source) => `/* eslint-disable */
// Made by scripts/place-art.mjs from service/gen-display/artSource.ts. Change that file, never this one.
import React from 'react';
import { ART_PIECES } from '../service/gen-display/artPieces';
${transform(source, { transforms: ['jsx'], production: true }).code}
export default Art;
`;
