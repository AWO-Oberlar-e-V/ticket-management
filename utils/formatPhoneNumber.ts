export const formatPhoneNumber = (phonerNumber: string) => {
  // +49-1387-24254744 to 138724254744
  return phonerNumber.replaceAll("-", " ");
};
