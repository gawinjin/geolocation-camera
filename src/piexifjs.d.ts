declare module 'piexifjs' {
  const piexif: {
    GPSIFD: Record<string, number>;
    dump(data: { GPS?: Record<number, unknown> }): string;
    insert(exif: string, jpeg: string): string;
  };

  export default piexif;
}
