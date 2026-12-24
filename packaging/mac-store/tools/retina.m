// A Retina screen of 1440 x 900 points (2880 x 1800 pixels) for GitHub's Mac, which has only a plain one. Used to take the
// App Store pictures. It's never part of the app. Prints the screen's number, then stays until it's stopped.
//   clang -fobjc-arc -framework Foundation -framework CoreGraphics retina.m -o retina && ./retina &
#import <CoreGraphics/CoreGraphics.h>
#import <Foundation/Foundation.h>

@interface CGVirtualDisplayDescriptor : NSObject
@property(strong) dispatch_queue_t queue;
@property(strong) NSString *name;
@property unsigned int maxPixelsWide, maxPixelsHigh, serialNum, productID, vendorID;
@property CGSize sizeInMillimeters;
@end
@interface CGVirtualDisplayMode : NSObject
- (instancetype)initWithWidth:(unsigned int)width height:(unsigned int)height refreshRate:(double)rate;
@end
@interface CGVirtualDisplaySettings : NSObject
@property unsigned int hiDPI;
@property(strong) NSArray *modes;
@end
@interface CGVirtualDisplay : NSObject
@property(readonly) unsigned int displayID;
- (instancetype)initWithDescriptor:(CGVirtualDisplayDescriptor *)descriptor;
- (BOOL)applySettings:(CGVirtualDisplaySettings *)settings;
@end

int main(void) {
    @autoreleasepool {
        CGVirtualDisplayDescriptor *about = [[NSClassFromString(@"CGVirtualDisplayDescriptor") alloc] init];
        about.queue = dispatch_get_main_queue();
        about.name = @"Retina";
        about.maxPixelsWide = 2880;
        about.maxPixelsHigh = 1800;
        about.sizeInMillimeters = CGSizeMake(331, 207);
        about.serialNum = 1;
        about.productID = 1;
        about.vendorID = 1;
        CGVirtualDisplay *screen = [[NSClassFromString(@"CGVirtualDisplay") alloc] initWithDescriptor:about];
        CGVirtualDisplaySettings *settings = [[NSClassFromString(@"CGVirtualDisplaySettings") alloc] init];
        settings.hiDPI = 1;
        settings.modes = @[ [[NSClassFromString(@"CGVirtualDisplayMode") alloc] initWithWidth:1440 height:900 refreshRate:60] ];
        if (!screen || ![screen applySettings:settings]) { printf("no virtual screen here\n"); return 1; }
        [NSThread sleepForTimeInterval:2];
        CGDirectDisplayID old = CGMainDisplayID();
        CGDisplayConfigRef change;
        CGBeginDisplayConfiguration(&change);
        CGConfigureDisplayOrigin(change, screen.displayID, 0, 0);
        if (old != screen.displayID) CGConfigureDisplayOrigin(change, old, 1440, 0);
        CGError error = CGCompleteDisplayConfiguration(change, kCGConfigureForSession);
        printf("screen %u, main %u, was %u, moved %d, %zu x %zu\n", screen.displayID, CGMainDisplayID(), old, error,
               CGDisplayPixelsWide(screen.displayID), CGDisplayPixelsHigh(screen.displayID));
        fflush(stdout);
        dispatch_main();
    }
}
