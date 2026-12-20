import { recipePhotoErrorKind } from '../../utils/recipePhoto';

describe('recipePhotoErrorKind', () => {
  it('maps quota code and 429 to quota', () => {
    expect(recipePhotoErrorKind({ code: 'RECIPE_PHOTO_QUOTA_EXCEEDED' })).toBe('quota');
    expect(recipePhotoErrorKind({ statusCode: 429 })).toBe('quota');
  });
  it('maps everything else to failed', () => {
    expect(recipePhotoErrorKind({ code: 'RECIPE_PHOTO_FAILED', statusCode: 502 })).toBe('failed');
    expect(recipePhotoErrorKind({})).toBe('failed');
  });
});
