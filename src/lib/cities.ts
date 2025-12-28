'use client';

export const CITIES = ['HOSUR', 'DHARMAPURI', 'SALEM', 'KALLAKURICHI'] as const;

export type City = (typeof CITIES)[number];
