import test from 'node:test';
import assert from 'node:assert/strict';
import PptxGenJS from 'pptxgenjs';

test('PowerPoint export remains functional with the fixed image-size dependency override', async () => {
  const presentation = new PptxGenJS();
  presentation.layout = 'LAYOUT_WIDE';
  const slide = presentation.addSlide();
  slide.addText('Zip Lens export validation', { x: 1, y: 1, w: 5, h: 1 });
  const output = await presentation.write('nodebuffer');
  assert.ok(Buffer.isBuffer(output));
  assert.equal(output.subarray(0, 2).toString('ascii'), 'PK');
  assert.ok(output.length > 1000);
});
