#import "SmallModelRunner.h"

#include <memory>
#include <vector>

#include "onnxruntime_cxx_api.h"

static void fail(NSError **error, const char *why) {
  if (error) *error = [NSError errorWithDomain:@"SmallModel" code:1 userInfo:@{NSLocalizedDescriptionKey : @(why)}];
}

@implementation SmallModelRunner {
  std::unique_ptr<Ort::Env> _env;
  std::unique_ptr<Ort::Session> _session;
}

- (nullable instancetype)initWithPath:(NSString *)path error:(NSError **)error {
  if (!(self = [super init])) return nil;
  try {
    _env = std::make_unique<Ort::Env>(ORT_LOGGING_LEVEL_WARNING, "small-check");
    Ort::SessionOptions options;
    options.SetIntraOpNumThreads(2);
    _session = std::make_unique<Ort::Session>(*_env, path.fileSystemRepresentation, options);
  } catch (const std::exception &problem) {
    fail(error, problem.what());
    return nil;
  }
  return self;
}

- (nullable NSNumber *)judge:(NSArray<NSNumber *> *)pieces error:(NSError **)error {
  try {
    std::vector<int64_t> ids;
    ids.reserve(pieces.count);
    for (NSNumber *piece in pieces) ids.push_back(piece.longLongValue);
    std::vector<int64_t> mask(ids.size(), 1);
    const int64_t shape[] = {1, static_cast<int64_t>(ids.size())};
    auto memory = Ort::MemoryInfo::CreateCpu(OrtArenaAllocator, OrtMemTypeDefault);
    Ort::Value inputs[] = {
        Ort::Value::CreateTensor<int64_t>(memory, ids.data(), ids.size(), shape, 2),
        Ort::Value::CreateTensor<int64_t>(memory, mask.data(), mask.size(), shape, 2),
    };
    const char *in[] = {"input_ids", "attention_mask"};
    const char *out[] = {"logits"};
    auto answers = _session->Run(Ort::RunOptions{nullptr}, in, inputs, 2, out, 1);
    return @(answers[0].GetTensorData<float>()[0]);
  } catch (const std::exception &problem) {
    fail(error, problem.what());
    return nil;
  }
}

@end
