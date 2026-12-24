// The smallest app with a web view: a line of ordinary text above, a page of plain lines below. Nothing of Selfkeeper is in it.
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
int main(void) {
    @autoreleasepool {
        NSApplication *app = [NSApplication sharedApplication];
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        NSWindow *window = [[NSWindow alloc] initWithContentRect:NSMakeRect(160, 120, 700, 560) styleMask:15 backing:NSBackingStoreBuffered defer:NO];
        window.title = @"Plain";
        NSTextField *label = [NSTextField labelWithString:@"This line is ordinary text, not a web page"];
        label.frame = NSMakeRect(20, 525, 600, 24);
        WKWebView *view = [[WKWebView alloc] initWithFrame:NSMakeRect(0, 0, 700, 510) configuration:[[WKWebViewConfiguration alloc] init]];
        [window.contentView addSubview:label];
        [window.contentView addSubview:view];
        NSMutableString *page = [NSMutableString stringWithString:@"<!doctype html><meta charset=utf-8>"];
        for (int n = 0; n < 200; n++) [page appendFormat:@"<p>Line %d of a very simple page</p>", n];
        [view loadHTMLString:page baseURL:nil];
        [window makeKeyAndOrderFront:nil];
        [app activateIgnoringOtherApps:YES];
        [app run];
    }
}
