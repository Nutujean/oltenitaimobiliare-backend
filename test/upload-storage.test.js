import assert from "node:assert/strict";
import { once } from "node:events";
import { Readable, Writable } from "node:stream";
import test from "node:test";
import { createImageStorage } from "../middleware/upload.js";

test("streams listing photos and keeps the URL and public ID used by existing routes", async () => {
  const chunks = [];
  const image = {
    secure_url: "https://res.cloudinary.com/example/image/upload/oltenitaimobiliare/example.webp",
    public_id: "oltenitaimobiliare/example",
    bytes: 4,
  };
  const uploader = {
    upload_stream(options, done) {
      assert.equal(options.resource_type, "image");
      assert.ok(options.allowed_formats.includes("webp"));
      return new Writable({
        write(chunk, _encoding, callback) {
          chunks.push(chunk);
          callback();
        },
        final(callback) {
          callback();
          done(null, image);
        },
      });
    },
    destroy(id, done) {
      assert.equal(id, image.public_id);
      done(null, { result: "ok" });
    },
  };
  const storage = createImageStorage(uploader);
  const file = await new Promise((resolve, reject) => {
    storage._handleFile({}, { stream: Readable.from([Buffer.from("test")]) }, (error, result) => {
      if (error) reject(error);
      else resolve(result);
    });
  });
  assert.equal(Buffer.concat(chunks).toString(), "test");
  assert.deepEqual(file, { path: image.secure_url, filename: image.public_id, size: image.bytes });
  await new Promise((resolve, reject) => storage._removeFile({}, file, (error) => {
    if (error) reject(error);
    else resolve();
  }));
});

test("propagates a failed upload once even if the provider callback also fails", async () => {
  const failure = new Error("upload interrupted");
  let calls = 0;
  let destination;
  const storage = createImageStorage({
    upload_stream(_options, done) {
      destination = new Writable({
        write(_chunk, _encoding, callback) {
          done(failure);
          callback(failure);
        },
      });
      return destination;
    },
  });
  storage._handleFile({}, { stream: Readable.from([Buffer.from("test")]) }, (error) => {
    assert.equal(error, failure);
    calls += 1;
  });
  await assert.rejects(once(destination, "close"), failure);
  assert.equal(calls, 1);
});
