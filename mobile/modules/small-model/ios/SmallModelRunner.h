// Opens the small model and asks it (SmallModelRunner.mm): ONNX Runtime speaks C++, which Swift can't call by itself.

#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

@interface SmallModelRunner : NSObject
- (nullable instancetype)initWithPath:(NSString *)path error:(NSError **)error;
/// The pieces of a question and a text in, how well the text answers out.
- (nullable NSNumber *)judge:(NSArray<NSNumber *> *)pieces error:(NSError **)error;
@end

NS_ASSUME_NONNULL_END
